import { describe, it, expect, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  default: Object.assign(() => Promise.resolve([]), {
    options: { parsers: {}, serializers: {} },
  }),
}));

const {
  isNoteContentType,
  isNoteVisibility,
  normalizeNoteBody,
  NOTE_CONTENT_TYPES,
  NOTE_VISIBILITIES,
} = await import("./contentNotes");

describe("Typen und Sichtbarkeiten", () => {
  it("kennt die vier Inhaltsarten und freie Notizen", () => {
    expect([...NOTE_CONTENT_TYPES]).toEqual([
      "character",
      "mission",
      "mission_log",
      "archive",
      "standalone",
    ]);
    expect(isNoteContentType("character")).toBe(true);
    expect(isNoteContentType("standalone")).toBe(true);
    expect(isNoteContentType("dialogue")).toBe(false);
    expect(isNoteContentType("")).toBe(false);
  });

  it("kennt genau zwei Sichtbarkeiten", () => {
    expect([...NOTE_VISIBILITIES]).toEqual(["private", "group"]);
    expect(isNoteVisibility("private")).toBe(true);
    expect(isNoteVisibility("public")).toBe(false);
  });
});

describe("normalizeNoteBody", () => {
  it("trimmt und vereinheitlicht Zeilenenden", () => {
    expect(normalizeNoteBody("  Hallo\r\nWelt  ")).toBe("Hallo\nWelt");
  });

  it("verwirft leere Eingaben", () => {
    expect(normalizeNoteBody("")).toBeNull();
    expect(normalizeNoteBody("   \n  ")).toBeNull();
  });

  it("erhält lange Texte vollständig", () => {
    const long = "x".repeat(100_000);
    expect(normalizeNoteBody(long)).toBe(long);
  });

  it("lässt normalen Text unverändert", () => {
    expect(normalizeNoteBody("Kurze Notiz.")).toBe("Kurze Notiz.");
  });
});
