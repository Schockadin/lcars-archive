import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sql: vi.fn(),
  list: vi.fn(),
  user: vi.fn(),
  viewer: vi.fn(),
}));
vi.mock("@/lib/rag", () => ({}));
vi.mock("@/lib/ragLimiter", () => ({}));
vi.mock("@/lib/db", () => ({ default: mocks.sql }));
vi.mock("@/app/user/dal", () => ({ requireOwnUser: mocks.user }));
vi.mock("@/lib/roles", () => ({ getRoleMap: vi.fn().mockResolvedValue({}) }));
vi.mock("@/lib/visibility", () => ({ resolveViewer: mocks.viewer }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/contentNotes", () => ({ listNotesForUser: mocks.list }));
import { addNoteCommentAction, listNoteCommentsAction } from "./actions";

describe("Kommentare zu Notizen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user.mockResolvedValue({ id: 1 });
    mocks.viewer.mockReturnValue({ userId: 1 });
    mocks.sql.mockResolvedValue([{ id: 3 }]);
  });
  it("verweigert private und nicht sichtbare Notizen", async () => {
    mocks.list.mockResolvedValue([{ id: 2, visibility: "private" }]);
    expect(await listNoteCommentsAction(2)).toEqual([]);
    expect(await addNoteCommentAction(2, "Text")).toHaveProperty("error");
    expect(await addNoteCommentAction(9, "Text")).toHaveProperty("error");
    expect(mocks.sql).not.toHaveBeenCalled();
  });
  it("speichert Kommentare nur für sichtbare Gruppennotizen", async () => {
    mocks.list.mockResolvedValue([{ id: 2, visibility: "group" }]);
    expect(await addNoteCommentAction(2, " Text ")).toEqual({});
    expect(mocks.sql).toHaveBeenCalledOnce();
    expect(await listNoteCommentsAction(2)).toEqual([{ id: 3 }]);
  });
  it("verwirft leere Kommentare", async () => {
    expect(await addNoteCommentAction(2, "  ")).toHaveProperty("error");
    expect(mocks.sql).not.toHaveBeenCalled();
  });
});
