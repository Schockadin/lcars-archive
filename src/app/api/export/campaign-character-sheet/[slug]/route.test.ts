// @vitest-environment node
import { PDFDocument } from "pdf-lib";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getIngameYear } from "@/lib/campaign";
import { getPublishedCharacterStats, type OwnCharacterStats } from "@/lib/characters";
import { EMPTY_CHARACTER_STATS } from "@/lib/characterStats";
import { requireNonGuest } from "@/lib/dal";
import { DEFAULT_CROP } from "@/lib/portraitCrop";
import { GET } from "./route";

vi.mock("@/lib/campaign", () => ({ getIngameYear: vi.fn() }));
vi.mock("@/lib/characters", () => ({ getPublishedCharacterStats: vi.fn() }));
vi.mock("@/lib/dal", () => ({ requireNonGuest: vi.fn() }));

const sheet = {
  id: 2,
  slug: "figuren-slug",
  name: "Ch'Krä",
  dateOfBirth: "2215-05-20",
  rank: "Commander",
  species: "Mensch",
  portrait: null,
  portraitCrop: DEFAULT_CROP,
  stats: { ...EMPTY_CHARACTER_STATS, talents: ["Ein Talent"] },
} satisfies OwnCharacterStats;

const context = { params: Promise.resolve({ slug: sheet.slug }) };
const url = `https://example.test/api/export/campaign-character-sheet/${sheet.slug}`;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getPublishedCharacterStats).mockResolvedValue(sheet);
  vi.mocked(getIngameYear).mockResolvedValue(2241);
});

describe("Kampagnen-Charakterbogen als PDF", () => {
  it("prüft die Kampagnenberechtigung vor dem Laden des Bogens", async () => {
    vi.mocked(requireNonGuest).mockRejectedValueOnce(new Error("FORBIDDEN"));

    await expect(GET(new Request(url), context)).rejects.toThrow("FORBIDDEN");
    expect(getPublishedCharacterStats).not.toHaveBeenCalled();
  });

  it("liefert für einen unveröffentlichten oder unbekannten Charakter kein PDF", async () => {
    vi.mocked(getPublishedCharacterStats).mockResolvedValueOnce(null);

    const response = await GET(new Request(`${url}?inline=1`), context);

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).not.toContain("application/pdf");
    expect(getIngameYear).not.toHaveBeenCalled();
  });

  it.each([
    ["", "attachment"],
    ["?inline=1", "inline"],
  ])("liefert das erste Blatt mit Content-Disposition %s %s", async (query, disposition) => {
    const response = await GET(new Request(`${url}${query}`), context);

    expect(getPublishedCharacterStats).toHaveBeenCalledWith(sheet.slug);
    expect(getIngameYear).toHaveBeenCalledOnce();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(
      `${disposition}; filename="charakterbogen-ch-krae.pdf"`,
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");

    const pdf = await PDFDocument.load(await response.arrayBuffer());
    expect(pdf.getTitle()).toBe(`Charakterbogen ${sheet.name}`);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
  });
});
