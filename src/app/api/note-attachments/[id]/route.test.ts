import { describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ sql: vi.fn(), viewer: vi.fn(), notes: vi.fn() }));
vi.mock("@/lib/db", () => ({ default: m.sql }));
vi.mock("@/lib/visibility", () => ({ getViewer: m.viewer }));
vi.mock("@/lib/contentNotes", () => ({ listNotesForUser: m.notes }));
import { GET } from "./route";
const call = (id = "1") =>
  GET(new Request("http://localhost/api/note-attachments/1"), {
    params: Promise.resolve({ id }),
  });

describe("Notizanhänge herunterladen", () => {
  it("verweigert Gäste und nicht sichtbare Notizen", async () => {
    m.viewer.mockResolvedValueOnce(null);
    expect((await call()).status).toBe(401);
    m.viewer.mockResolvedValue({ userId: 2 });
    m.sql.mockResolvedValue([
      { note_id: 4, file_name: "geheim.txt", data: Buffer.from("geheim") },
    ]);
    m.notes.mockResolvedValue([]);
    expect((await call()).status).toBe(404);
    expect(m.sql).toHaveBeenCalledTimes(1);
  });
  it("liefert sichtbare Dateien nur als Download und ohne Cache", async () => {
    m.viewer.mockResolvedValue({ userId: 1 });
    m.sql
      .mockResolvedValueOnce([{ note_id: 4, file_name: "bild.png" }])
      .mockResolvedValueOnce([{ data: Buffer.from("abc") }]);
    m.notes.mockResolvedValue([{ id: 4 }]);
    const response = await call();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toMatch(/^attachment;/);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.text()).toBe("abc");
  });
});
