import "server-only";
import sql from "@/lib/db";
import { generateEmbedding, toVectorLiteral } from "@/lib/embeddings";
import type { EmbeddingContentType } from "@/lib/embeddings";
import { escapeLikePattern } from "@/lib/search";
import type { Viewer } from "@/lib/visibility";
import { PUBLIC_CONTENT_INDEX_VERSION } from "@/lib/publicContent";
import { embeddingSourceFingerprint } from "@/lib/embeddingSource";
import { missionHref } from "@/lib/contentRoutes";

// Retrieval- + Generation-Pipeline des RAG-Systems.
//   1. Frage → OpenAI-Embedding (dieselben 1536 Dimensionen wie der Index).
//   2. Vektorsuche in content_embeddings mit Cosine-Distance (<=>) + RBAC-
//      Vorfilter auf der aktuellen Quellzeile und ihrem Inhalts-Fingerprint.
//   3. Prompt aus System-Prompt + Kontext-Chunks + Frage bauen.
//   4. Cloudflare Workers AI (Open-Weight-LLM) mit Streaming aufrufen.
//
// Der Cloudflare-Aufruf läuft per Raw-fetch gegen die REST-API (kein SDK) —
// gleiche Linie wie der Resend-Aufruf in src/lib/mailCore.ts.

// Empfohlenes Modell (Plan): 70B, FP8-quantisiert, Streaming. Über
// CLOUDFLARE_AI_MODEL überschreibbar (z.B. auf ein kleineres/schnelleres oder
// später ein proprietäres — nur dieser eine Wert ändert sich).
const DEFAULT_CF_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

// Kontext-Budget: bis zu RETRIEVAL_LIMIT Chunks (Vektor + Keyword,
// dedupliziert) landen im Prompt. Höher als der ursprüngliche Top-8, damit auch
// verstreute Detail-Infos mitkommen (Qualitäts-Fix).
export const RETRIEVAL_LIMIT = 10;
// Wie viele Kandidaten die reine Vektorsuche bzw. die Keyword-Suche liefern,
// bevor beide zusammengeführt werden.
const VECTOR_LIMIT = 8;
const KEYWORD_LIMIT = 5;

export type RagContentType = EmbeddingContentType | "session_log";

export interface RetrievedChunk {
  contentType: RagContentType;
  contentId: number;
  chunkText: string;
  title: string | null;
  slug: string | null;
  href: string | null;
  distance: number;
}

// Eine Quelle (dedupliziert je Inhalt) für die Anzeige unter der Antwort.
export interface RagSource {
  contentType: RagContentType;
  title: string;
  href: string | null;
}

// Cloudflare-Account-ID: bevorzugt CLOUDFLARE_ACCOUNT_ID, fällt aber auf die
// bereits fürs R2-Storage gesetzte R2_ACCOUNT_ID zurück (dieselbe
// Cloudflare-Account-ID, siehe src/lib/r2Backup.ts) — so muss keine doppelte
// Variable gepflegt werden. Workers AI und R2 liegen im selben Account.
function cloudflareAccountId(): string | undefined {
  return process.env.CLOUDFLARE_ACCOUNT_ID || process.env.R2_ACCOUNT_ID;
}

// Ob das RAG konfiguriert ist: Embedding (OpenAI) für die Frage UND
// Generierung (Cloudflare). Ohne eines von beiden ist die Route nicht nutzbar.
export function hasRagConfig(): boolean {
  return Boolean(
    process.env.OPENAI_API_KEY &&
    cloudflareAccountId() &&
    process.env.CLOUDFLARE_AI_API_TOKEN,
  );
}

// ---------------------------------------------------------------------------
// RBAC
// ---------------------------------------------------------------------------

// Reine Vorschau des RBAC-Filters, den die Retrieval-Query in SQL abbildet —
// spiegelt canView() aus src/lib/visibility.ts auf den
// denormalisierten Embedding-Feldern. Als eigenständige, testbare Funktion
// gehalten (Unit-Tests), damit die sicherheitskritische Logik nicht nur im
// SQL-String lebt.
//
// Bewusst konservativ bei Entwürfen: is_draft sieht NUR der Owner (kein
// GM/Admin-Bypass), auch für Missionen — strenger als canViewMissionDraft,
// aber nie zu freizügig (ein RAG-Kontext soll keine fremden Entwürfe zitieren).
export function chunkAllowedForViewer(
  row: {
    ownerId: number | null;
    isDraft: boolean;
    isActive: boolean;
  },
  viewer: Viewer | null,
): boolean {
  if (!row.isActive) return false;
  const isOwner =
    viewer != null && row.ownerId != null && viewer.userId === row.ownerId;
  if (!row.isDraft) return true;
  if (viewer?.permissions.includes("content.view_all")) return true;
  return isOwner;
}

// ---------------------------------------------------------------------------
// Retrieval (hybrid: Vektor + Keyword)
// ---------------------------------------------------------------------------

// Der Index ist asynchron und damit keine Autorisierungsquelle. Jede Suche
// prüft den aktuellen Inhalt und seinen Stand: ein verspätetes Embedding darf
// weder entzogene Rechte noch inzwischen entfernten Text wieder freigeben.
function rbacFilter(viewer: Viewer | null) {
  const viewerId = viewer?.userId ?? -1;
  const canViewAll = viewer?.permissions.includes("content.view_all") ?? false;
  const canManageMissions =
    viewer?.permissions.includes("missions.manage") ?? false;
  const current = (alias: string, owner: string) => sql`
    ${sql(alias)}.deleted_at IS NULL
    AND (
      ${sql(alias)}.is_draft = FALSE OR ${canViewAll}
      OR ${sql(alias)}.${sql(owner)} = ${viewerId}
    )
  `;
  return sql`
    e.metadata->>'publicContentVersion' = ${String(PUBLIC_CONTENT_INDEX_VERSION)}
    AND (
      (e.content_type = 'character' AND EXISTS (
        SELECT 1 FROM characters c
        WHERE c.id = e.content_id AND ${current("c", "player_id")}
          AND e.metadata->>'sourceFingerprint' = ${embeddingSourceFingerprint(sql, "character")}
      ))
      OR (e.content_type = 'mission' AND EXISTS (
        SELECT 1 FROM missions m
        WHERE m.id = e.content_id AND ${current("m", "owner_user_id")}
          AND e.metadata->>'sourceFingerprint' = ${embeddingSourceFingerprint(sql, "mission")}
      ))
      OR (e.content_type = 'mission_log' AND EXISTS (
        SELECT 1 FROM mission_logs ml JOIN missions m ON m.id = ml.mission_id
        WHERE ml.id = e.content_id AND ${current("ml", "owner_user_id")}
          AND e.metadata->>'sourceFingerprint' = ${embeddingSourceFingerprint(sql, "mission_log")}
          AND m.deleted_at IS NULL
          AND (m.is_draft = FALSE OR ${canViewAll} OR ${canManageMissions})
      ))
      OR (e.content_type IN ('archive_entry', 'dialogue') AND EXISTS (
        SELECT 1 FROM archive_entries a
        WHERE a.id = e.content_id AND ${current("a", "owner_user_id")}
          AND e.metadata->>'sourceFingerprint' = ${embeddingSourceFingerprint(sql, "archive_entry")}
          AND (
            (e.content_type = 'archive_entry' AND a.category <> 'dialogue')
            OR (e.content_type = 'dialogue' AND a.category = 'dialogue' AND a.dialogue_open = FALSE)
          )
      ))
    )
  `;
}

// Kleine deutsche Stoppwortliste — die Keyword-Suche soll auf inhaltstragende
// Begriffe (Namen, Spezies, Orte …) zielen, nicht auf Frage-Floskeln.
const GERMAN_STOPWORDS = new Set([
  "oder",
  "und",
  "der",
  "die",
  "das",
  "was",
  "wie",
  "wer",
  "wo",
  "wann",
  "warum",
  "wir",
  "ihr",
  "sie",
  "ein",
  "eine",
  "einen",
  "einem",
  "eines",
  "dem",
  "den",
  "des",
  "mit",
  "für",
  "von",
  "aus",
  "ist",
  "sind",
  "war",
  "waren",
  "hat",
  "habe",
  "haben",
  "über",
  "unter",
  "zum",
  "zur",
  "bei",
  "nicht",
  "auch",
  "noch",
  "nur",
  "mehr",
  "kann",
  "könnt",
  "können",
  "gibt",
  "welche",
  "welcher",
  "welches",
  "wissen",
  "weiß",
  "etwas",
  "alles",
  "man",
  "dass",
  "als",
  "wenn",
  "dann",
  "diese",
  "dieser",
  "dieses",
  "ihre",
  "sein",
]);

// Zieht inhaltstragende Suchbegriffe aus der Frage (≥4 Zeichen, keine
// Stoppwörter), max. 8. Basis der lexikalischen Ergänzungssuche.
export function extractQueryTerms(question: string): string[] {
  const words = question.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [];
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const w of words) {
    if (GERMAN_STOPWORDS.has(w) || seen.has(w)) continue;
    seen.add(w);
    terms.push(w);
    if (terms.length >= 8) break;
  }
  return terms;
}

interface RetrievalRow {
  id: number;
  content_type: EmbeddingContentType;
  content_id: number;
  chunk_text: string;
  title: string | null;
  slug: string | null;
  href: string | null;
  distance: number;
}

// Hybride Suche: die semantische Vektorsuche liefert die thematisch nächsten
// Chunks, die lexikalische Keyword-Suche (pg_trgm/ILIKE) fängt zusätzlich
// Treffer ein, die exakte Eigennamen enthalten, aber semantisch etwas abseits
// liegen (häufigste Ursache für „berücksichtigt bekannte Infos nicht"). Beide
// laufen mit demselben RBAC-Filter; die Ergebnisse werden per Zeilen-ID
// dedupliziert, Vektortreffer zuerst.
export async function retrieveChunks(
  question: string,
  viewer: Viewer | null,
  limit: number = RETRIEVAL_LIMIT,
): Promise<RetrievedChunk[]> {
  const embedding = await generateEmbedding(question);
  const vec = toVectorLiteral(embedding);
  const rbac = rbacFilter(viewer);

  const vectorRows = await sql<RetrievalRow[]>`
    SELECT id, content_type, content_id, chunk_text, title, slug, href,
           embedding <=> ${vec}::vector AS distance
    FROM content_embeddings e
    WHERE ${rbac}
    ORDER BY embedding <=> ${vec}::vector ASC
    LIMIT ${VECTOR_LIMIT}
  `;

  const terms = extractQueryTerms(question);
  let keywordRows: RetrievalRow[] = [];
  if (terms.length > 0) {
    const patterns = terms.map((t) => `%${escapeLikePattern(t)}%`);
    keywordRows = await sql<RetrievalRow[]>`
      SELECT id, content_type, content_id, chunk_text, title, slug, href,
             embedding <=> ${vec}::vector AS distance
      FROM content_embeddings e
      WHERE ${rbac}
        AND chunk_text ILIKE ANY(${patterns})
      ORDER BY similarity(chunk_text, ${question}) DESC
      LIMIT ${KEYWORD_LIMIT}
    `;
  }

  // Vektortreffer zuerst, danach Keyword-Treffer, die noch nicht dabei sind.
  const merged: RetrievalRow[] = [];
  const seen = new Set<number>();
  for (const r of [...vectorRows, ...keywordRows]) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    merged.push(r);
    if (merged.length >= limit) break;
  }

  return merged.map((r) => ({
    contentType: r.content_type,
    contentId: r.content_id,
    chunkText: r.chunk_text,
    title: r.title,
    slug: r.slug,
    href: r.href,
    distance: Number(r.distance),
  }));
}

// Session-Zusammenfassungen werden direkt aus der aktuellen Datenbank gelesen.
// Die Volltextsuche nutzt nur den öffentlichen Teil und dieselben Missionsrechte
// wie die Chronik; sie benötigt weder einen Backfill noch asynchrone Embeddings.
export async function retrieveSessionLogChunks(
  missionSlug: string,
  question: string,
  viewer: Viewer,
): Promise<RetrievedChunk[]> {
  const terms = extractQueryTerms(question).join(" OR ");
  const canViewDraft =
    viewer.permissions.includes("missions.manage") ||
    viewer.permissions.includes("content.view_all");
  const rows = await sql<
    { id: number; ingame_date: string; snippet: string }[]
  >`
    WITH search AS (SELECT websearch_to_tsquery('german', ${terms}) AS query),
    visible AS (
      SELECT b.id, b.ingame_date, split_part(b.body_md, '<!-- private -->', 1) AS body
      FROM mission_synopsis_blocks b JOIN missions m ON m.id = b.mission_id
      WHERE m.slug = ${missionSlug} AND m.deleted_at IS NULL
        AND (NOT m.is_draft OR ${canViewDraft})
    )
    SELECT v.id, v.ingame_date::text AS ingame_date,
      CASE WHEN length(v.body) <= 1600 THEN v.body
        WHEN to_tsvector('german', v.body) @@ search.query
        THEN ts_headline('german', v.body, search.query,
          'StartSel="", StopSel="", MaxWords=160, MinWords=60, MaxFragments=2')
        ELSE left(v.body, 1600) END AS snippet
    FROM visible v CROSS JOIN search
    WHERE btrim(v.body) <> ''
    ORDER BY ts_rank(to_tsvector('german', v.body), search.query) DESC, v.ingame_date DESC, v.id DESC
    LIMIT ${RETRIEVAL_LIMIT}
  `;
  return rows.map((row) => ({
    contentType: "session_log",
    contentId: row.id,
    chunkText: row.snippet,
    title: `Session-Log ${row.ingame_date}`,
    slug: missionSlug,
    href: `${missionHref(missionSlug)}#mission-synopsis-${row.id}`,
    distance: 0,
  }));
}

// Mischt beide Quellenarten; bei nur einer Art steht ihr das ganze Budget zu.
export function combineMissionNoteChunks(
  logs: RetrievedChunk[],
  sessions: RetrievedChunk[],
  question = "",
): RetrievedChunk[] {
  const sessionCount = Math.min(
    sessions.length,
    logs.length ? Math.max(5, RETRIEVAL_LIMIT - logs.length) : RETRIEVAL_LIMIT,
  );
  return [
    ...sessions.slice(0, sessionCount),
    ...logs.slice(0, RETRIEVAL_LIMIT - sessionCount),
  ].map((chunk) => {
    const text = chunk.chunkText;
    const lower = text.toLocaleLowerCase("de");
    const positions = extractQueryTerms(question)
      .map((term) => lower.indexOf(term))
      .filter((index) => index >= 0);
    const start = positions.length
      ? Math.max(0, Math.min(...positions) - 500)
      : 0;
    return { ...chunk, chunkText: text.slice(start, start + 1600) };
  });
}

// Semantische Suche ausschließlich in aktuellen, sichtbaren Logs der Mission.
export async function retrieveMissionLogChunks(
  missionSlug: string,
  question: string,
  viewer: Viewer,
): Promise<RetrievedChunk[]> {
  const [embedding, sessions] = await Promise.all([
    generateEmbedding(question),
    retrieveSessionLogChunks(missionSlug, question, viewer),
  ]);
  const vec = toVectorLiteral(embedding);
  const rbac = rbacFilter(viewer);
  const rows = await sql<RetrievalRow[]>`
    SELECT e.id, e.content_type, e.content_id, e.chunk_text, e.title, e.slug, e.href,
           e.embedding <=> ${vec}::vector AS distance
    FROM content_embeddings e
    JOIN mission_logs log ON log.id = e.content_id
    JOIN missions mission ON mission.id = log.mission_id
    WHERE e.content_type = 'mission_log' AND mission.slug = ${missionSlug} AND ${rbac}
    ORDER BY e.embedding <=> ${vec}::vector ASC
    LIMIT ${RETRIEVAL_LIMIT}
  `;
  const logs = rows.map(
    (r): RetrievedChunk => ({
      contentType: r.content_type,
      contentId: r.content_id,
      chunkText: r.chunk_text,
      title: r.title,
      slug: r.slug,
      href: r.href,
      distance: Number(r.distance),
    }),
  );
  return combineMissionNoteChunks(logs, sessions, question);
}

// Dedupliziert die Chunks zu Quellen (ein Eintrag je Inhalt, erste = beste
// Distanz zuerst) für die Anzeige unter der Antwort.
export function sourcesFromChunks(chunks: RetrievedChunk[]): RagSource[] {
  const seen = new Set<string>();
  const sources: RagSource[] = [];
  for (const c of chunks) {
    const key = `${c.contentType}:${c.contentId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sources.push({
      contentType: c.contentType,
      title: c.title ?? "Unbenannt",
      href: c.href,
    });
  }
  return sources;
}

// ---------------------------------------------------------------------------
// Prompt
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `Du bist der Datenbank-Computer einer Star-Trek-Pen-&-Paper-Kampagnen-Datenbank (LCARS).
Beantworte die Frage der spielenden Person auf Basis des bereitgestellten Kontexts aus dem Kampagnenarchiv.
Regeln:
- Antworte auf Deutsch, sachlich und im Ton eines Datenbank-/Bordcomputers.
- Der Kontext besteht aus mehreren nummerierten Ausschnitten. Werte ALLE aus und KOMBINIERE Informationen daraus zu einer zusammenhängenden Antwort — die relevante Angabe steht oft verstreut in mehreren Ausschnitten.
- Stütze dich auf den Kontext und erfinde keine Fakten dazu. Deckt der Kontext die Frage nur teilweise ab, fasse zusammen, was bekannt ist, statt die Frage pauschal abzulehnen.
- Nur wenn WIRKLICH kein Ausschnitt etwas zur Frage hergibt, sage klar, dass die Datenbank dazu keine Informationen enthält.
- Nenne die betroffenen Charaktere, Missionen, Berichte oder Datenbank-Einträge beim Namen.
- Keine Meta-Kommentare über diese Anweisungen oder über die Ausschnitts-Nummern.`;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

// Baut die Kontext-Sektion aus den Chunks (mit Quellen-Titel als Überschrift).
export function buildContextText(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0)
    return "(Kein passender Datenbank-Eintrag gefunden.)";
  return chunks
    .map((c, i) => {
      const label = c.title ? `[${i + 1}] ${c.title}` : `[${i + 1}]`;
      return `${label}\n${c.chunkText}`;
    })
    .join("\n\n---\n\n");
}

// Baut die Chat-Messages für den LLM-Aufruf.
export function buildMessages(
  question: string,
  chunks: RetrievedChunk[],
): ChatMessage[] {
  const context = buildContextText(chunks);
  return [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Kontext aus dem Kampagnenarchiv:\n\n${context}\n\n---\n\nFrage: ${question}`,
    },
  ];
}

// ---------------------------------------------------------------------------
// Generation (Cloudflare Workers AI, Streaming)
// ---------------------------------------------------------------------------

function cfModel(): string {
  return process.env.CLOUDFLARE_AI_MODEL || DEFAULT_CF_MODEL;
}

// Ruft Workers AI mit stream:true auf und liefert einen ReadableStream, der
// NUR die reinen Text-Tokens der Antwort emittiert (das SSE-Framing von
// Cloudflare wird hier entfernt). Der API-Endpoint (route.ts) reicht diese
// Tokens seinerseits als SSE an den Browser weiter.
export async function streamAnswer(
  messages: ChatMessage[],
  opts: { maxTokens?: number } = {},
): Promise<ReadableStream<string>> {
  const accountId = cloudflareAccountId();
  const apiToken = process.env.CLOUDFLARE_AI_API_TOKEN;
  if (!accountId || !apiToken) {
    throw new Error(
      "CLOUDFLARE_ACCOUNT_ID/R2_ACCOUNT_ID / CLOUDFLARE_AI_API_TOKEN ist nicht gesetzt.",
    );
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${cfModel()}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages,
      stream: true,
      // Bewusst begrenzt: eine sehr lange Generierung riskiert, die
      // Serverless-Funktionslaufzeit zu sprengen (Abbruch mitten im Stream).
      // ~800 Tokens reichen für eine ausführliche Kampagnen-Antwort.
      max_tokens: opts.maxTokens ?? 800,
    }),
  });

  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    throw new Error(`Workers AI antwortete mit ${res.status}: ${body}`);
  }

  return parseCloudflareSse(res.body);
}

// Verarbeitet eine einzelne SSE-Zeile (`data: {"response":"…"}`) und gibt das
// `response`-Feld weiter. [DONE]/leere/kaputte Zeilen werden übersprungen.
function emitSseLine(
  line: string,
  controller: ReadableStreamDefaultController<string>,
): void {
  const trimmed = line.trim();
  if (!trimmed.startsWith("data:")) return;
  const payload = trimmed.slice("data:".length).trim();
  if (payload === "" || payload === "[DONE]") return;
  try {
    const json = JSON.parse(payload) as { response?: string };
    if (json.response) controller.enqueue(json.response);
  } catch {
    // Unvollständiges/fehlerhaftes JSON-Event überspringen.
  }
}

// Cloudflares Streaming-Antwort ist ein text/event-stream: Zeilen der Form
// `data: {"response":"…"}` und abschließend `data: [DONE]`. Wir extrahieren
// je Event das `response`-Feld und geben nur diesen Text weiter.
function parseCloudflareSse(
  body: ReadableStream<Uint8Array>,
): ReadableStream<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  return new ReadableStream<string>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        // Residualen Buffer als letztes Event verarbeiten — endet der Stream
        // mit einer nicht per \n abgeschlossenen data:-Zeile, ginge sonst das
        // letzte Token der Antwort verloren.
        emitSseLine(buffer, controller);
        buffer = "";
        controller.close();
        return;
      }
      buffer += decoder.decode(value, { stream: true });
      // Vollständige, durch Zeilenumbruch getrennte Events verarbeiten; einen
      // evtl. unvollständigen Rest im Buffer belassen.
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) emitSseLine(line, controller);
    },
    cancel() {
      void reader.cancel();
    },
  });
}
