// @vitest-environment node
import {
  decodePDFRawStream,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
} from "pdf-lib";
import { describe, expect, it } from "vitest";
import { EMPTY_CHARACTER_STATS } from "@/lib/characterStats";
import { renderCharacterSheetPdf, renderPersonnelFilePdf } from "./CharacterSheetPdfDocument";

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

// 4 × 2 Pixel mit vier farbigen Quadranten. Das Querformat erzwingt `cover`.
const PORTRAIT = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAFUlEQVR4nGP4z8Dwn4EBTMDQfzACAHCpCff5D7xDAAAAAElFTkSuQmCC";

async function portraitMatrix(bytes: Buffer): Promise<number[]> {
  const pdf = await PDFDocument.load(bytes);
  const page = pdf.getPage(0);
  const resources = page.node.lookup(PDFName.of("Resources"), PDFDict);
  const images = resources.lookup(PDFName.of("XObject"), PDFDict);
  const portraitName = images.entries().find(([, ref]) => {
    const image = pdf.context.lookup(ref);
    return image instanceof PDFRawStream
      && image.dict.lookupMaybe(PDFName.of("Width"), PDFNumber)?.asNumber() === 4
      && image.dict.lookupMaybe(PDFName.of("Height"), PDFNumber)?.asNumber() === 2;
  })?.[0].toString();
  const stream = page.node.lookup(PDFName.of("Contents"));
  if (!(stream instanceof PDFRawStream)) throw new Error("PDF-Seiteninhalt fehlt.");
  const operators = Buffer.from(decodePDFRawStream(stream).decode()).toString("ascii");
  const matrix = [...operators.matchAll(/^([\d. -]+) cm\n(\/\S+) Do$/gm)]
    .find(([, , name]) => name === portraitName)?.[1];
  return matrix?.split(" ").map(Number) ?? [];
}

describe("Porträtausschnitt im Charakterbogen-PDF", () => {
  it.each([
    ["mittig", { zoom: 1, x: 50, y: 50 }, [325.5, 0, 0, -162.75, -89.625, 162.75]],
    ["herangezoomt und versetzt", { zoom: 1.5, x: 30, y: 70 }, [488.25, 0, 0, -244.125, -102.6, 187.1625]],
  ] as const)("entspricht dem Ausschnitt im Browser (%s)", async (_label, crop, expected) => {
    const bytes = await renderPersonnelFilePdf({
      name: "Erste Figur",
      rank: null,
      species: null,
      portrait: PORTRAIT,
      portraitCrop: crop,
      stats: EMPTY_CHARACTER_STATS,
    });

    // Wie im Browser füllt `cover` den Bildkasten von 195 × 217 px. Zoom
    // und Position verankern das Bild am selben Punkt. Die Matrix des PDF
    // verwendet dafür Punkte (0,75 pt/px) und die Unterkante des Bildes
    // relativ zum Bildkasten. Dessen Seitentransformation steht separat.
    const matrix = await portraitMatrix(bytes);
    expect(matrix).toHaveLength(expected.length);
    expected.forEach((value, index) => expect(matrix[index]).toBeCloseTo(value, 3));
  });
});
