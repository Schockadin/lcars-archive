// @vitest-environment node
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { EMPTY_CHARACTER_STATS } from "@/lib/characterStats";
import { renderCharacterSheetPdf } from "./CharacterSheetPdfDocument";

describe("renderCharacterSheetPdf", () => {
  it("behält die zusätzlichen Blätter der vollständigen Bogenfassung bei", async () => {
    const bytes = await renderCharacterSheetPdf({
      name: "Erste Figur",
      rank: null,
      species: null,
      portrait: null,
      stats: { ...EMPTY_CHARACTER_STATS, talents: ["Ein Talent"] },
      earnedAp: 0,
      talents: [],
      campaignRules: [],
      bioMarkdown: "Eine kurze Biografie.",
    });

    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(4);
  });
});
