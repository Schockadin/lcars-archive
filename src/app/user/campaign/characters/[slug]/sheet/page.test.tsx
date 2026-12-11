import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { getIngameYear } from "@/lib/campaign";
import { getPublishedCharacterStats } from "@/lib/characters";
import { EMPTY_CHARACTER_STATS } from "@/lib/characterStats";
import { requireNonGuest } from "@/lib/dal";
import { DEFAULT_CROP } from "@/lib/portraitCrop";
import CampaignCharacterSheetPage from "./page";

vi.mock("@/lib/campaign", () => ({ getIngameYear: vi.fn() }));
vi.mock("@/lib/characters", () => ({ getPublishedCharacterStats: vi.fn() }));
vi.mock("@/lib/dal", () => ({ requireNonGuest: vi.fn() }));
vi.mock("@/components/PageMeta", () => ({ default: () => null }));

const props = { params: Promise.resolve({ slug: "erste-figur" }) };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Charakterbogen in der Kampagne", () => {
  it("prüft die Berechtigung vor dem Laden des Bogens", async () => {
    vi.mocked(requireNonGuest).mockRejectedValueOnce(new Error("FORBIDDEN"));

    await expect(CampaignCharacterSheetPage(props)).rejects.toThrow("FORBIDDEN");
    expect(getPublishedCharacterStats).not.toHaveBeenCalled();
  });

  it("liefert für einen unveröffentlichten oder unbekannten Charakter keine Ansicht", async () => {
    vi.mocked(getPublishedCharacterStats).mockResolvedValueOnce(null);

    await expect(CampaignCharacterSheetPage(props)).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
    expect(getIngameYear).not.toHaveBeenCalled();
  });

  it("rendert genau das erste Blatt mit Geburtsdatum und Charakterwerten", async () => {
    vi.mocked(getPublishedCharacterStats).mockResolvedValueOnce({
      id: 2,
      slug: "erste-figur",
      name: "Erste Figur",
      dateOfBirth: "2215-05-20",
      rank: "Commander",
      species: "Mensch",
      portrait: null,
      portraitCrop: DEFAULT_CROP,
      stats: { ...EMPTY_CHARACTER_STATS, assignment: "USS Endeavour" },
    });
    vi.mocked(getIngameYear).mockResolvedValueOnce(2241);

    const { container } = render(await CampaignCharacterSheetPage(props));

    expect(getPublishedCharacterStats).toHaveBeenCalledWith("erste-figur");
    expect(screen.getByRole("heading", { name: "Charakterbogen · Erste Figur" })).toBeVisible();
    expect(screen.getByText("20.05.2215 (26 Jahre)")).toBeVisible();
    expect(screen.getByText("USS Endeavour")).toBeVisible();
    expect(container.querySelectorAll("article .pf-sheet")).toHaveLength(1);
    expect(container.querySelector("article .pf-doc")).toBeNull();
    expect(screen.queryByRole("link", { name: /Biografie/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "PDF herunterladen" })).toHaveAttribute(
      "href",
      "/api/export/campaign-character-sheet/erste-figur",
    );
    expect(screen.getByRole("link", { name: "PDF herunterladen" })).toHaveAttribute("download");
    expect(screen.getByRole("button", { name: "PDF drucken" })).toBeVisible();
  });
});
