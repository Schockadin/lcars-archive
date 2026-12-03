import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  sql: vi.fn(),
  list: vi.fn(),
  targets: vi.fn(),
  add: vi.fn(),
  user: vi.fn(),
  viewer: vi.fn(),
  permission: vi.fn(),
  limit: vi.fn(),
  config: vi.fn(),
  retrieve: vi.fn(),
  messages: vi.fn(),
  stream: vi.fn(),
  sources: vi.fn(),
  logError: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ default: m.sql }));
vi.mock("@/app/user/dal", () => ({ requireOwnUser: m.user }));
vi.mock("@/lib/roles", () => ({ getRoleMap: vi.fn().mockResolvedValue({}) }));
vi.mock("@/lib/visibility", () => ({
  resolveViewer: m.viewer,
  viewerHasPermission: m.permission,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/contentNotes", () => ({
  listNotesForUser: m.list,
  listNoteTargetsForUser: m.targets,
  addUserNote: m.add,
}));
vi.mock("@/lib/errorLog", () => ({ logCaughtError: m.logError }));
vi.mock("@/lib/ragLimiter", () => ({ checkAndRecordRagRequest: m.limit }));
vi.mock("@/lib/rag", () => ({
  hasRagConfig: m.config,
  retrieveMissionLogChunks: m.retrieve,
  buildMessages: m.messages,
  streamAnswer: m.stream,
  sourcesFromChunks: m.sources,
}));
import {
  uploadNoteAttachmentAction,
  listNoteAttachmentsAction,
  createMissionRagNoteAction,
} from "./actions";

describe("Notizanhänge und Missionssuche", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.user.mockResolvedValue({});
    m.viewer.mockReturnValue({ userId: 1 });
    m.list.mockResolvedValue([]);
    m.permission.mockReturnValue(true);
    m.config.mockReturnValue(true);
    m.targets.mockResolvedValue([{ type: "mission", slug: "m" }]);
    m.limit.mockResolvedValue(false);
    m.retrieve.mockResolvedValue([{ chunkText: "Fakten" }]);
    m.messages.mockReturnValue([]);
    m.sources.mockReturnValue([
      { title: "Log", href: "/chronologie/mission/m/log" },
    ]);
    m.stream.mockResolvedValue(
      new ReadableStream({
        start(c) {
          c.enqueue("Antwort");
          c.close();
        },
      }),
    );
  });
  it("schützt Anhänge gegen fremde und unsichtbare Notizen", async () => {
    const form = new FormData();
    form.set("noteId", "7");
    form.set("file", new File(["Inhalt"], "bild.png"));
    expect(await listNoteAttachmentsAction(7)).toEqual([]);
    expect(await uploadNoteAttachmentAction(form)).toHaveProperty("error");
    m.list.mockResolvedValue([{ id: 7, canEdit: false }]);
    expect(await uploadNoteAttachmentAction(form)).toHaveProperty("error");
    expect(m.sql).not.toHaveBeenCalled();
  });
  it("erlaubt bearbeitbare Anhänge", async () => {
    const form = new FormData();
    form.set("noteId", "7");
    form.set("file", new File(["Inhalt"], "bild.png"));
    m.list.mockResolvedValue([{ id: 7, canEdit: true }]);
    m.sql.mockResolvedValue([]);
    expect(await uploadNoteAttachmentAction(form)).toEqual({});
    expect(m.sql).toHaveBeenCalledOnce();
  });
  it("verweigert fremde Missionen und fehlende RAG-Berechtigung", async () => {
    m.permission.mockReturnValue(false);
    expect(await createMissionRagNoteAction("m", "Frage")).toHaveProperty(
      "error",
    );
    m.permission.mockReturnValue(true);
    m.targets.mockResolvedValue([]);
    expect(await createMissionRagNoteAction("m", "Frage")).toHaveProperty(
      "error",
    );
    expect(m.retrieve).not.toHaveBeenCalled();
    expect(m.add).not.toHaveBeenCalled();
  });
  it("speichert die Antwort mit Quellen als private Missionsnotiz", async () => {
    expect(await createMissionRagNoteAction("m", "Was geschah?")).toEqual({});
    expect(m.retrieve).toHaveBeenCalledWith("m", "Was geschah?", { userId: 1 });
    expect(m.stream).toHaveBeenCalledWith([], { maxTokens: 600 });
    expect(m.add).toHaveBeenCalledWith(
      { userId: 1 },
      expect.stringContaining("/chronologie/mission/m/log"),
      "private",
      { type: "mission", slug: "m" },
    );
  });
  it("erstellt auch aus Session-Logs allein eine private Notiz mit Quelle", async () => {
    m.retrieve.mockResolvedValue([
      { contentType: "session_log", chunkText: "Fakten" },
    ]);
    m.sources.mockReturnValue([
      {
        title: "Session-Log",
        href: "/chronologie/mission/m#mission-synopsis-4",
      },
    ]);
    expect(await createMissionRagNoteAction("m", "Frage")).toEqual({});
    expect(m.messages).toHaveBeenCalledWith(
      expect.stringContaining("Einsatzberichte und Session-Logs"),
      expect.any(Array),
    );
    expect(m.add).toHaveBeenCalledWith(
      { userId: 1 },
      expect.stringContaining("#mission-synopsis-4"),
      "private",
      { type: "mission", slug: "m" },
    );
  });
  it("protokolliert Fehler der Generierung ohne eine Notiz anzulegen", async () => {
    const error = new Error("KI nicht erreichbar");
    m.retrieve.mockRejectedValue(error);
    expect(await createMissionRagNoteAction("m", "Frage")).toHaveProperty(
      "error",
    );
    expect(m.logError).toHaveBeenCalledWith(
      error,
      "user/notes:createMissionRagNoteAction",
    );
    expect(m.add).not.toHaveBeenCalled();
  });
  it("legt bei fehlenden Treffern keine Notiz an", async () => {
    m.retrieve.mockResolvedValue([]);
    expect(
      await createMissionRagNoteAction("m", "Was geschah?"),
    ).toHaveProperty("error");
    expect(m.add).not.toHaveBeenCalled();
  });
});
