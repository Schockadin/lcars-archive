import { afterEach, expect, it, vi } from "vitest";
import sql from "@/lib/db";
import { runArchiveUpdateStep } from "@/lib/archiveUpdates";

vi.mock("@/lib/revalidate", () => ({ revalidateArchiveEntry: vi.fn() }));
vi.mock("@/lib/realtimeServer", () => ({ publishContentChanged: vi.fn() }));
vi.mock("@/lib/embeddingSync", () => ({ syncEmbeddings: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function fixtures() {
  const [entry] = await sql<{ id: number }[]>`
    INSERT INTO archive_entries (slug, title, category, content, source_md, metadata)
    VALUES ('station', 'Raumstation Alpha', 'location', 'Alt', 'Alt<!-- private -->Geheim',
      '{"aliases":["Alpha-Station"]}'::jsonb) RETURNING id
  `;
  const [mission] = await sql<{ id: number }[]>`
    INSERT INTO missions (slug, title) VALUES ('mission', 'Mission') RETURNING id
  `;
  const [log] = await sql<{ id: number }[]>`
    INSERT INTO mission_logs (slug, mission_id, title, content, source_md)
    VALUES ('log', ${mission.id}, 'Log', '', 'Die Alpha-Station wurde repariert.<!-- private -->Vertraulich') RETURNING id
  `;
  return { entry: entry.id, mission: mission.id, log: log.id };
}

it("uses the selected mission, preserves history and processes a source version once", async () => {
  const { entry, mission } = await fixtures();
  const generate = vi.fn(async () => "Die Station wurde repariert.");
  expect(await runArchiveUpdateStep([mission + 1], null, generate)).toBe("done");
  expect(await runArchiveUpdateStep([mission], null, generate)).toBe("updated");
  expect(await runArchiveUpdateStep([mission], null, generate)).toBe("done");
  expect(generate).toHaveBeenCalledTimes(1);
  const [row] = await sql<{ source_md: string; content: string }[]>`SELECT source_md, content FROM archive_entries WHERE id = ${entry}`;
  expect(row.source_md).toContain("Die Station wurde repariert.");
  expect(row.source_md).toContain("<!-- private -->Geheim");
  expect(row.content).not.toContain("Geheim");
  const [revision] = await sql<{ source_md: string }[]>`SELECT source_md FROM content_revisions WHERE content_type = 'archive' AND content_id = ${entry} ORDER BY id DESC LIMIT 1`;
  expect(revision.source_md).toBe("Alt<!-- private -->Geheim");
});

it("never processes drafts, deleted sources or opted-out entries", async () => {
  const { entry, mission, log } = await fixtures();
  const generate = vi.fn(async () => null);
  await sql`UPDATE mission_logs SET is_draft = true WHERE id = ${log}`;
  expect(await runArchiveUpdateStep([mission], null, generate)).toBe("done");
  await sql`UPDATE mission_logs SET is_draft = false, deleted_at = NOW() WHERE id = ${log}`;
  expect(await runArchiveUpdateStep([mission], null, generate)).toBe("done");
  await sql`UPDATE mission_logs SET deleted_at = NULL WHERE id = ${log}`;
  await sql`UPDATE archive_entries SET archive_auto_update_since = NULL WHERE id = ${entry}`;
  expect(await runArchiveUpdateStep([mission], null, generate)).toBe("done");
  expect(generate).not.toHaveBeenCalled();
});

it("takes new synopsis blocks automatically, but leaves historical sources to the manual run", async () => {
  const { entry, mission, log } = await fixtures();
  await sql`UPDATE mission_logs SET updated_at = NOW() - INTERVAL '1 year' WHERE id = ${log}`;
  await sql`UPDATE archive_entries SET archive_auto_update_since = NOW() WHERE id = ${entry}`;
  await sql`INSERT INTO mission_synopsis_blocks (mission_id, ingame_date, body_md)
    VALUES (${mission}, '2241-07-11', 'Die Raumstation Alpha empfing Besuch.')`;
  const generate = vi.fn(async () => null);
  expect(await runArchiveUpdateStep(null, null, generate)).toBe("unchanged");
  expect(await runArchiveUpdateStep(null, null, generate)).toBe("done");
  expect(await runArchiveUpdateStep([mission], null, generate)).toBe("unchanged");
  expect(await runArchiveUpdateStep([mission], null, generate)).toBe("done");
  expect(generate).toHaveBeenCalledTimes(2);
});

it("checks opt-out again after the model returns", async () => {
  const { entry, mission } = await fixtures();
  expect(await runArchiveUpdateStep([mission], null, async () => {
    await sql`UPDATE archive_entries SET archive_auto_update_since = NULL WHERE id = ${entry}`;
    return "Nicht speichern.";
  })).toBe("conflict");
  const [row] = await sql<{ source_md: string }[]>`SELECT source_md FROM archive_entries WHERE id = ${entry}`;
  expect(row.source_md).toBe("Alt<!-- private -->Geheim");
});

it("does not match names hidden in private source text", async () => {
  const { mission, log } = await fixtures();
  await sql`UPDATE mission_logs SET source_md = 'Unrelated<!-- private -->Alpha-Station' WHERE id = ${log}`;
  const generate = vi.fn(async () => null);
  expect(await runArchiveUpdateStep([mission], null, generate)).toBe("done");
  expect(generate).not.toHaveBeenCalled();
});

it("sends only public text to OpenAI and saves a verified structured addition", async () => {
  const { entry, mission } = await fixtures();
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
  expect(await runArchiveUpdateStep([mission], null)).toBe("updated");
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
    quelle: { text: "Die Alpha-Station wurde repariert." },
  });
  const [row] = await sql<{ source_md: string }[]>`SELECT source_md FROM archive_entries WHERE id = ${entry}`;
  expect(row.source_md).toContain("Die Station wurde repariert.");
});

it.each([401, 403, 404, 429, 503])("keeps the pair retryable after OpenAI HTTP %s", async (status) => {
  const { entry, mission } = await fixtures();
  vi.stubEnv("OPENAI_API_KEY", "test-token");
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ error: { message: "provider details" } }, { status }))
    .mockResolvedValueOnce(Response.json({
      choices: [{ finish_reason: "stop", message: { content: '{"addition":null,"evidence":null}' } }],
    }));
  vi.stubGlobal("fetch", fetchMock);
  await expect(runArchiveUpdateStep([mission], null)).rejects.toThrow(`HTTP ${status}`);
  const checks = await sql`SELECT 1 FROM archive_update_checks WHERE archive_entry_id = ${entry}`;
  expect(checks).toHaveLength(0);
  expect(await runArchiveUpdateStep([mission], null)).toBe("unchanged");
  expect(await runArchiveUpdateStep([mission], null)).toBe("done");
});
