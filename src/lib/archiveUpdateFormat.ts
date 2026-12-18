import type { ArchiveUpdateCursor } from "./archiveUpdateTypes";

export function parseArchiveAddition(response: string, sourceBody: string): string | null {
  const value: unknown = JSON.parse(response.trim());
  if (!value || typeof value !== "object" || !("addition" in value)) {
    throw new Error("Ungültiges KI-Antwortformat.");
  }
  if (value.addition === null) return null;
  if (typeof value.addition !== "string") throw new Error("Ungültige Ergänzung.");
  const addition = value.addition.trim();
  // Nur kurzer Fließtext, keine fremden Links, HTML, Steuer-Marker oder
  // Überschriften. Die Quellenverlinkung setzt ausschließlich die App.
  if (!addition || addition.length > 2000 || /[<>#`]|\[|\]|https?:\/\//i.test(addition)) {
    throw new Error("Ungültiger Inhalt der KI-Ergänzung.");
  }
  if (!("evidence" in value) || typeof value.evidence !== "string"
      || value.evidence.trim().length < 8
      || !sourceBody.replace(/\s+/g, " ").includes(value.evidence.trim().replace(/\s+/g, " "))) {
    throw new Error("Die KI-Ergänzung enthält keinen überprüfbaren Quellenbeleg.");
  }
  return addition;
}

export function appendArchiveAdditions(source: string, additions: { text: string; href: string }[]): string {
  if (!additions.length) return source;
  const marker = source.indexOf("<!-- private -->");
  const publicSource = marker === -1 ? source : source.slice(0, marker);
  const suffix = marker === -1 ? "" : source.slice(marker);
  const items = additions.map(({ text, href }) =>
    `- ${text.replace(/\s*\r?\n\s*/g, " ")} ([Quelle](${href}))`);
  const section = `## Ergänzungen aus Missionslogs\n\n${items.join("\n")}`;
  return [publicSource.trimEnd(), section, suffix]
    .filter(Boolean)
    .join("\n\n");
}

export function validMissionSelection(value: unknown): value is number[] {
  return Array.isArray(value) && value.length > 0 && value.every(validId);
}

function validId(id: unknown): id is number {
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0 && id <= 2147483647;
}

export function validArchiveUpdateCursor(value: unknown): value is ArchiveUpdateCursor {
  if (!value || typeof value !== "object") return false;
  const { entryId, sourceId } = value as Partial<ArchiveUpdateCursor>;
  return validId(entryId) && validId(sourceId);
}
