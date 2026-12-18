import { afterEach, expect, it, vi } from "vitest";
import sql from "@/lib/db";
import { renderContentHtml } from "@/lib/autolink";
import { approveArchiveUpdate, previewArchiveUpdateStep } from "@/lib/archiveUpdates";
import type { ArchiveUpdatePreview } from "@/lib/archiveUpdateTypes";
import { insertUser } from "./helpers";

vi.mock("@/lib/revalidate", () => ({ revalidateArchiveEntry: vi.fn() }));
vi.mock("@/lib/realtimeServer", () => ({ publishContentChanged: vi.fn() }));
vi.mock("@/lib/embeddingSync", () => ({ syncEmbeddings: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function fixtures() {
  const admin = await insertUser({ role: "admin" });
  const [entry] = await sql<{ id: number }[]>`
    INSERT INTO archive_entries (slug, title, category, content, source_md, metadata)
    VALUES ('station', 'Raumstation Alpha', 'location', 'Alt', 'Alt<!-- private -->Geheim',
      '{"aliases":["Alpha-Station"]}'::jsonb) RETURNING id
  `;
  const [mission] = await sql<{ id: number }[]>`
    INSERT INTO missions (slug, title) VALUES ('mission', 'Mission') RETURNING id
  `;
  const body = "Die Alpha-Station wurde repariert. [[Raumstation Alpha|Die Anlage]]";
  const source = `${body}<!-- private -->Vertraulich`;
  const [log] = await sql<{ id: number }[]>`
    INSERT INTO mission_logs (slug, mission_id, title, content, source_md)
    VALUES ('log', ${mission.id}, 'Log', ${await renderContentHtml(source)}, ${source}) RETURNING id
  `;
  return { admin: admin.id, entry: entry.id, mission: mission.id, log: log.id, body };
}

function requireProposal(preview: ArchiveUpdatePreview) {
  if (preview.result !== "proposal") throw new Error(`expected proposal, got ${preview.result}`);
  return preview;
}

it("leaves the archive and check history untouched until an admin approves the exact proposal", async () => {
  const { admin, entry, mission } = await fixtures();
  const generate = vi.fn(async () => "Die Station wurde repariert.");
  expect(await previewArchiveUpdateStep([mission + 1], null, admin, generate)).toEqual({ result: "done" });
  const { cursor, proposal } = requireProposal(await previewArchiveUpdateStep([mission], null, admin, generate));
  expect(proposal).toMatchObject({
    entryTitle: "Raumstation Alpha", entryHref: "/archive/station",
    sourceLabel: "Mission · Log", sourceHref: "/chronologie/mission/mission/log",
    addition: "Die Station wurde repariert.",
  });
  const [before] = await sql<{ source_md: string }[]>`SELECT source_md FROM archive_entries WHERE id = ${entry}`;
  expect(before.source_md).toBe("Alt<!-- private -->Geheim");
  expect(await sql`SELECT 1 FROM archive_update_checks WHERE archive_entry_id = ${entry}`).toHaveLength(0);
  expect(await sql`SELECT 1 FROM content_revisions WHERE content_type = 'archive' AND content_id = ${entry}`).toHaveLength(0);
  expect(await previewArchiveUpdateStep([mission], cursor, admin, generate)).toEqual({ result: "done" });
  expect(generate).toHaveBeenCalledOnce();

  const [payload, signature] = proposal.token.split(".");
  expect(await approveArchiveUpdate([`${payload}.${signature.slice(0, -1)}!`], admin)).toBe("invalid");
  expect(await approveArchiveUpdate([proposal.token], admin + 1)).toBe("invalid");
  expect(await approveArchiveUpdate([proposal.token], admin)).toBe("updated");
  expect(await approveArchiveUpdate([proposal.token], admin)).toBe("conflict");
  expect(await previewArchiveUpdateStep([mission], null, admin, generate)).toEqual({ result: "done" });
  const [row] = await sql<{ source_md: string; content: string }[]>`SELECT source_md, content FROM archive_entries WHERE id = ${entry}`;
  expect(row.source_md).toContain("Die Station wurde repariert.");
  expect(row.source_md).toContain("<!-- private -->Geheim");
  expect(row.content).not.toContain("Geheim");
  const revisions = await sql<{ source_md: string; editor_id: number }[]>`
    SELECT source_md, editor_id FROM content_revisions WHERE content_type = 'archive' AND content_id = ${entry}
  `;
  expect(revisions).toEqual([{ source_md: before.source_md, editor_id: admin }]);
});

it("never proposes changes from drafts or deleted sources or for opted-out entries", async () => {
  const { admin, entry, mission, log } = await fixtures();
  const generate = vi.fn(async () => null);
  await sql`UPDATE mission_logs SET is_draft = true WHERE id = ${log}`;
  expect(await previewArchiveUpdateStep([mission], null, admin, generate)).toEqual({ result: "done" });
  await sql`UPDATE mission_logs SET is_draft = false, deleted_at = NOW() WHERE id = ${log}`;
  expect(await previewArchiveUpdateStep([mission], null, admin, generate)).toEqual({ result: "done" });
  await sql`UPDATE mission_logs SET deleted_at = NULL WHERE id = ${log}`;
  await sql`UPDATE archive_entries SET archive_auto_update_since = NULL WHERE id = ${entry}`;
  expect(await previewArchiveUpdateStep([mission], null, admin, generate)).toEqual({ result: "done" });
  expect(generate).not.toHaveBeenCalled();
});

it("saves confirmed proposals in one sourced section and one revision per entry", async () => {
  const { admin, entry, mission } = await fixtures();
  const source = "Die [Anlage](https://www.neo-archiv.de/archive/station?ansicht=alles#besuch) empfing Besuch. [Siehe auch](/archive/station).";
  await sql`INSERT INTO mission_logs (slug, mission_id, title, content, source_md)
    VALUES ('besuch', ${mission}, 'Besuch', ${await renderContentHtml(source)}, ${source})`;
  const generate = vi.fn(async ({ sourceTitle }: { sourceTitle: string }) =>
    sourceTitle === "Log" ? "Die Station wurde repariert." : "Die Station empfing Besuch.");
  const first = requireProposal(await previewArchiveUpdateStep([mission], null, admin, generate));
  const second = requireProposal(await previewArchiveUpdateStep([mission], first.cursor, admin, generate));
  expect(second.proposal.sourceHref).toBe("/chronologie/mission/mission/besuch");
  expect(await previewArchiveUpdateStep([mission], second.cursor, admin, generate)).toEqual({ result: "done" });

  expect(await approveArchiveUpdate([second.proposal.token, first.proposal.token], admin)).toBe("updated");
  const [row] = await sql<{ source_md: string }[]>`SELECT source_md FROM archive_entries WHERE id = ${entry}`;
  expect(row.source_md).toBe([
    "Alt",
    "## Ergänzungen aus Missionslogs\n\n- Die Station wurde repariert. ([Quelle](/chronologie/mission/mission/log))\n"
      + "- Die Station empfing Besuch. ([Quelle](/chronologie/mission/mission/besuch))",
    "<!-- private -->Geheim",
  ].join("\n\n"));
  expect(await sql`SELECT 1 FROM content_revisions WHERE content_type = 'archive' AND content_id = ${entry}`).toHaveLength(1);
  expect(await sql`SELECT 1 FROM archive_update_checks WHERE archive_entry_id = ${entry}`).toHaveLength(2);
});

it.each(["opt-out", "source edit", "link removal", "entry edit"])("rejects a stale proposal after %s", async (change) => {
  const { admin, entry, mission, log } = await fixtures();
  const { proposal } = requireProposal(await previewArchiveUpdateStep([mission], null, admin, async () => "Nicht speichern."));
  if (change === "opt-out") await sql`UPDATE archive_entries SET archive_auto_update_since = NULL WHERE id = ${entry}`;
  if (change === "source edit") await sql`UPDATE mission_logs SET source_md = 'Die Alpha-Station wurde erweitert.' WHERE id = ${log}`;
  if (change === "link removal") await sql`UPDATE mission_logs SET content = '<p>Die Raumstation Alpha wurde erweitert.</p>' WHERE id = ${log}`;
  if (change === "entry edit") await sql`UPDATE archive_entries SET source_md = 'Neuer Text' WHERE id = ${entry}`;
  expect(await approveArchiveUpdate([proposal.token], admin)).toBe("conflict");
  expect(await sql`SELECT 1 FROM archive_update_checks WHERE archive_entry_id = ${entry}`).toHaveLength(0);
});

it("ignores plain mentions, external and private links, data attributes and synopsis blocks", async () => {
  const { admin, mission, log } = await fixtures();
  const source = 'Raumstation Alpha und Alpha-Station. [Außerhalb](https://example.test/archive/station).<!-- private -->[[Raumstation Alpha]]';
  const html = `${await renderContentHtml(source)}<a data-href="/archive/station">Kein Link</a>`;
  await sql`UPDATE mission_logs SET source_md = ${source}, content = ${html} WHERE id = ${log}`;
  await sql`INSERT INTO mission_synopsis_blocks (mission_id, ingame_date, body_md)
    VALUES (${mission}, '2241-07-11', 'Die [Raumstation Alpha](/archive/station) empfing Besuch.')`;
  const generate = vi.fn(async () => null);
  expect(await previewArchiveUpdateStep([mission], null, admin, generate)).toEqual({ result: "done" });
  expect(generate).not.toHaveBeenCalled();
});

it("sends only public text to OpenAI and presents its verified structured addition", async () => {
  const { admin, mission, body: sourceBody } = await fixtures();
  vi.stubEnv("OPENAI_API_KEY", "test-token");
  vi.stubEnv("OPENAI_ARCHIVE_UPDATE_MODEL", "");
  const fetchMock = vi.fn<typeof fetch>(async () => Response.json({
    choices: [{
      finish_reason: "stop",
      message: { content: JSON.stringify({
        addition: "Die Station wurde repariert.",
        evidence: "Die Alpha-Station wurde repariert.",
      }) },
    }],
  }));
  vi.stubGlobal("fetch", fetchMock);
  const { proposal } = requireProposal(await previewArchiveUpdateStep([mission], null, admin));
  expect(proposal.addition).toBe("Die Station wurde repariert.");
  expect(fetchMock).toHaveBeenCalledOnce();
  const [[url, init]] = fetchMock.mock.calls;
  expect(url).toBe("https://api.openai.com/v1/chat/completions");
  expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-token");
  const body = JSON.parse(String(init?.body));
  expect(body).toMatchObject({
    model: "gpt-5.4-mini",
    store: false,
    response_format: { type: "json_schema", json_schema: { strict: true } },
  });
  expect(JSON.stringify(body.messages)).not.toContain("Geheim");
  expect(JSON.stringify(body.messages)).not.toContain("Vertraulich");
  expect(JSON.parse(body.messages[1].content)).toMatchObject({
    aliase: ["Alpha-Station"],
    bisher: "Alt",
    quelle: { text: sourceBody },
  });
});

it("returns the failed pair and a readable error without exposing the provider body", async () => {
  const { admin, mission } = await fixtures();
  vi.stubEnv("OPENAI_API_KEY", "test-token");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({
    error: { message: "provider payload" },
  }, { status: 413 })));
  expect(await previewArchiveUpdateStep([mission], null, admin)).toMatchObject({
    result: "failed",
    issue: {
      entryTitle: "Raumstation Alpha",
      sourceHref: "/chronologie/mission/mission/log",
      message: "OpenAI hat die Prüfung abgelehnt (HTTP 413).",
    },
  });
});

it.each([401, 403, 404, 429, 503])("keeps the pair retryable after OpenAI HTTP %s", async (status) => {
  const { admin, entry, mission } = await fixtures();
  vi.stubEnv("OPENAI_API_KEY", "test-token");
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ error: { message: "provider details" } }, { status }))
    .mockResolvedValueOnce(Response.json({
      choices: [{ finish_reason: "stop", message: { content: '{"addition":null,"evidence":null}' } }],
    }));
  vi.stubGlobal("fetch", fetchMock);
  await expect(previewArchiveUpdateStep([mission], null, admin)).rejects.toThrow(`HTTP ${status}`);
  expect(await sql`SELECT 1 FROM archive_update_checks WHERE archive_entry_id = ${entry}`).toHaveLength(0);
  const noAddition = await previewArchiveUpdateStep([mission], null, admin);
  expect(noAddition.result).toBe("unchanged");
  if (noAddition.result === "unchanged") {
    expect(await previewArchiveUpdateStep([mission], noAddition.cursor, admin)).toEqual({ result: "done" });
  }
});
