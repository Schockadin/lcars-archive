"use server";

import { revalidatePath } from "next/cache";
import sql from "@/lib/db";
import { requireOwnUser } from "@/app/user/dal";
import {
  addUserNote,
  deleteNote,
  listNotesForUser,
  listNoteTargetsForUser,
  updateNote,
} from "@/lib/contentNotes";
import { isNoteContentType, isNoteVisibility } from "@/lib/contentNoteTypes";
import { getRoleMap } from "@/lib/roles";
import { resolveViewer, viewerHasPermission } from "@/lib/visibility";
import {
  buildMessages,
  hasRagConfig,
  retrieveMissionLogChunks,
  sourcesFromChunks,
  streamAnswer,
} from "@/lib/rag";
import { checkAndRecordRagRequest } from "@/lib/ragLimiter";
import { logCaughtError } from "@/lib/errorLog";

async function ownViewer() {
  const user = await requireOwnUser();
  return resolveViewer(user, await getRoleMap());
}

export async function getMyNotesAction() {
  return listNotesForUser(await ownViewer());
}

export async function getNoteTargetsAction() {
  return listNoteTargetsForUser(await ownViewer());
}

export async function createMyNoteAction(input: {
  body: string;
  visibility: string;
  targetType: string | null;
  targetSlug: string | null;
}): Promise<{ error?: string }> {
  const viewer = await ownViewer();
  if (!input.body.trim()) return { error: "Die Notiz ist leer." };
  if (!isNoteVisibility(input.visibility))
    return { error: "Ungültige Sichtbarkeit." };
  let target: {
    type: "character" | "mission" | "mission_log" | "archive";
    slug: string;
  } | null = null;
  if (input.targetType !== null || input.targetSlug !== null) {
    if (
      !input.targetType ||
      !isNoteContentType(input.targetType) ||
      input.targetType === "standalone" ||
      !input.targetSlug
    ) {
      return { error: "Ungültiger Eintrag." };
    }
    target = { type: input.targetType, slug: input.targetSlug };
  }
  try {
    await addUserNote(viewer, input.body, input.visibility, target);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Der Eintrag ist nicht verfügbar."
    ) {
      return { error: error.message };
    }
    throw error;
  }
  revalidatePath("/user/notes");
  return {};
}

export async function editMyNoteAction(
  id: number,
  body: string,
): Promise<{ error?: string }> {
  const viewer = await ownViewer();
  if (!Number.isInteger(id) || id <= 0) return { error: "Ungültige Notiz." };
  if (!body.trim()) return { error: "Die Notiz ist leer." };
  const note = (
    await listNotesForUser(viewer, { id, includeBody: false })
  ).find((item) => item.id === id);
  if (!note?.canEdit)
    return { error: "Notiz nicht gefunden oder keine Berechtigung." };
  if (!(await updateNote(id, viewer, body)))
    return { error: "Notiz nicht gefunden oder keine Berechtigung." };
  revalidatePath("/user/notes");
  return {};
}

export async function deleteMyNoteAction(
  id: number,
): Promise<{ error?: string }> {
  const viewer = await ownViewer();
  if (!Number.isInteger(id) || id <= 0) return { error: "Ungültige Notiz." };
  const note = (
    await listNotesForUser(viewer, { id, includeBody: false })
  ).find((item) => item.id === id);
  if (!note?.canEdit)
    return { error: "Notiz nicht gefunden oder keine Berechtigung." };
  if (!(await deleteNote(id, viewer)))
    return { error: "Notiz nicht gefunden oder keine Berechtigung." };
  revalidatePath("/user/notes");
  return {};
}

// Die Sichtbarkeit des Ziels wird bei jedem Zugriff erneut geprüft.
export async function listNoteCommentsAction(noteId: number) {
  const viewer = await ownViewer();
  if (!Number.isSafeInteger(noteId) || noteId <= 0) return [];
  const note = (
    await listNotesForUser(viewer, { id: noteId, includeBody: false })
  ).find((item) => item.id === noteId);
  if (!note || note.visibility !== "group") return [];
  const rows = await sql<
    {
      id: number;
      body: string;
      author_name: string | null;
      created_at: string;
    }[]
  >`
    SELECT c.id, c.body, u.name AS author_name, c.created_at::text AS created_at
    FROM content_note_comments c LEFT JOIN users u ON u.id = c.author_id
    WHERE c.note_id = ${noteId} ORDER BY c.id
  `;
  return rows.map((row) => ({ ...row }));
}

export async function addNoteCommentAction(
  noteId: number,
  body: string,
): Promise<{ error?: string }> {
  const viewer = await ownViewer();
  if (!Number.isSafeInteger(noteId) || noteId <= 0 || !body.trim())
    return { error: "Ungültiger Kommentar." };
  const note = (
    await listNotesForUser(viewer, { id: noteId, includeBody: false })
  ).find((item) => item.id === noteId);
  if (!note || note.visibility !== "group")
    return { error: "Notiz nicht verfügbar." };
  // Die Sichtbarkeit kann sich zwischen Prüfung und Schreiben ändern.
  const rows = await sql<{ id: number }[]>`
    INSERT INTO content_note_comments (note_id, author_id, body)
    SELECT id, ${viewer.userId}, ${body.trim()} FROM content_notes
    WHERE id = ${noteId} AND visibility = 'group' RETURNING id
  `;
  if (!rows.length) return { error: "Notiz nicht verfügbar." };
  revalidatePath("/user/notes");
  return {};
}

export async function listNoteAttachmentsAction(noteId: number) {
  const viewer = await ownViewer();
  if (!Number.isSafeInteger(noteId) || noteId <= 0) return [];
  const note = (
    await listNotesForUser(viewer, { id: noteId, includeBody: false })
  ).find((item) => item.id === noteId);
  if (!note) return [];
  const rows = await sql<
    { id: number; file_name: string; size_bytes: number }[]
  >`
    SELECT id, file_name, size_bytes FROM content_note_attachments
    WHERE note_id = ${noteId} ORDER BY id
  `;
  return rows.map((row) => ({ ...row }));
}

export async function uploadNoteAttachmentAction(
  formData: FormData,
): Promise<{ error?: string }> {
  const viewer = await ownViewer();
  const noteId = Number(formData.get("noteId"));
  const file = formData.get("file");
  if (
    !Number.isSafeInteger(noteId) ||
    noteId <= 0 ||
    !(file instanceof File) ||
    file.size === 0 ||
    file.size > 5 * 1024 * 1024
  )
    return { error: "Bitte eine Datei bis 5 MB auswählen." };
  const note = (
    await listNotesForUser(viewer, { id: noteId, includeBody: false })
  ).find((item) => item.id === noteId);
  if (!note?.canEdit) return { error: "Notiz nicht verfügbar." };
  const name =
    Array.from(file.name, (char) =>
      char.charCodeAt(0) < 32 ||
      char.charCodeAt(0) === 127 ||
      char === "/" ||
      char === "\\"
        ? "_"
        : char,
    )
      .slice(0, 200)
      .join("") || "Datei";
  const bytes = Buffer.from(await file.arrayBuffer());
  await sql`INSERT INTO content_note_attachments (note_id, file_name, data, size_bytes)
    VALUES (${noteId}, ${name}, ${bytes}, ${bytes.length})`;
  revalidatePath("/user/notes");
  return {};
}

export async function deleteNoteAttachmentAction(
  noteId: number,
  attachmentId: number,
): Promise<{ error?: string }> {
  const viewer = await ownViewer();
  if (
    !Number.isSafeInteger(noteId) ||
    noteId <= 0 ||
    !Number.isSafeInteger(attachmentId) ||
    attachmentId <= 0
  )
    return { error: "Ungültiger Anhang." };
  const note = (
    await listNotesForUser(viewer, { id: noteId, includeBody: false })
  ).find((item) => item.id === noteId);
  if (!note?.canEdit) return { error: "Notiz nicht verfügbar." };
  await sql`DELETE FROM content_note_attachments WHERE id = ${attachmentId} AND note_id = ${noteId}`;
  revalidatePath("/user/notes");
  return {};
}

// Ergebnisse bleiben privat: sichtbare Entwürfe dürfen nicht durch eine
// automatisch geteilte Zusammenfassung an andere Personen gelangen.
export async function createMissionRagNoteAction(
  missionSlug: string,
  question: string,
): Promise<{ error?: string }> {
  const viewer = await ownViewer();
  if (!viewerHasPermission(viewer, "rag.use"))
    return { error: "Keine Berechtigung für den Datenbank-Assistenten." };
  if (!hasRagConfig())
    return { error: "Der Datenbank-Assistent ist nicht konfiguriert." };
  if (
    typeof missionSlug !== "string" ||
    !missionSlug ||
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 1000
  )
    return { error: "Bitte eine Frage mit höchstens 1000 Zeichen eingeben." };
  if (
    !(await listNoteTargetsForUser(viewer)).some(
      (target) => target.type === "mission" && target.slug === missionSlug,
    )
  )
    return { error: "Mission nicht verfügbar." };
  if (await checkAndRecordRagRequest(viewer.userId))
    return { error: "Zu viele Anfragen. Bitte kurz warten." };
  try {
    const chunks = await retrieveMissionLogChunks(
      missionSlug,
      question.trim(),
      viewer,
    );
    if (!chunks.length)
      return {
        error: "Keine durchsuchbaren Missions- oder Session-Logs gefunden.",
      };
    const messages = buildMessages(
      `Erstelle eine sachliche Notiz zu: ${question.trim()}. Nutze ausschließlich die bereitgestellten Einsatzberichte und Session-Logs.`,
      chunks,
    );
    // Die Action wartet auf die vollständige Antwort. Ein begrenztes
    // Ausgabe-Budget hält bei langen Missionslogs mehr Zeit für Suche und
    // Speichern innerhalb der Plattformlaufzeit frei.
    const stream = await streamAnswer(messages, { maxTokens: 600 });
    let answer = "";
    const reader = stream.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      answer += value;
    }
    if (!answer.trim())
      return { error: "Der Assistent hat keine Antwort geliefert." };
    const sources = sourcesFromChunks(chunks).filter((source) =>
      source.href?.startsWith("/chronologie/mission/"),
    );
    const references = sources
      .map(
        (source) =>
          `- [${source.title.replace(/[\[\]]/g, "")}](${source.href})`,
      )
      .join("\n");
    await addUserNote(
      viewer,
      `${answer.trim()}${references ? `\n\n### Quellen\n${references}` : ""}`,
      "private",
      { type: "mission", slug: missionSlug },
    );
    revalidatePath("/user/notes");
    return {};
  } catch (error) {
    await logCaughtError(error, "user/notes:createMissionRagNoteAction");
    return {
      error: "Die Notiz konnte nicht erzeugt werden. Bitte versuche es erneut.",
    };
  }
}
