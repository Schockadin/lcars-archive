import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { loadNewContentData, type NewContentData } from "@/app/user/content/newContentData";
import { normalizeCharacterMetadata } from "@/lib/characterFormat";
import { getCharacterListItems, type CharacterListItem } from "@/lib/characters";
import { requireNonGuest } from "@/lib/dal";
import { getRoleMap } from "@/lib/roles";
import CampaignCharactersPage from "./page";

vi.mock("@/lib/dal", () => ({ requireNonGuest: vi.fn() }));
vi.mock("@/lib/characters", () => ({ getCharacterListItems: vi.fn() }));
vi.mock("@/lib/roles", () => ({ getRoleMap: vi.fn() }));
vi.mock("@/app/user/content/newContentData", () => ({ loadNewContentData: vi.fn() }));
vi.mock("@/app/user/dialogues/new/actions", () => ({ createDialogueAction: vi.fn() }));
vi.mock("@/app/actions/editorDrafts", () => ({
  loadEditorDraft: vi.fn(async () => null),
  saveEditorDraft: vi.fn(),
}));
vi.mock("@/app/_shared/MarkdownEditor", () => ({
  default: ({ id }: { id: string }) => <textarea id={id} name="bodyMarkdown" />,
}));
vi.mock("@/components/PageMeta", () => ({ default: () => null }));

function character(
  id: number,
  name: string,
  slug: string,
  playerId: number | null,
  status: CharacterListItem["status"] = "active",
): CharacterListItem {
  return {
    id,
    name,
    slug,
    status,
    player_id: playerId,
    is_draft: false,
    updated_at: "2241-07-12",
    metadata: normalizeCharacterMetadata(null),
    thumbnail: null,
    thumbnailCrop: null,
  };
}

const own = character(1, "Tuvok", "tuvok", 4);
const partner = character(2, "Michael Burnham", "michael-burnham", 5);
const unassigned = character(3, "Philippa Georgiou", "philippa-georgiou", null, "retired");
const data: NewContentData = {
  userId: 4,
  missionLog: null,
  mission: null,
  event: null,
  dialogue: {
    ownCharacters: [own],
    partnerCharacters: [{ id: 2, slug: "michael-burnham", name: "Michael Burnham", playerId: 5, playerName: "Jo" }],
    npcs: [],
    canPlayNpcs: false,
    gms: [],
    locations: [],
    defaultLogDate: null,
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireNonGuest).mockResolvedValue({ id: 4 } as Awaited<ReturnType<typeof requireNonGuest>>);
  vi.mocked(getCharacterListItems).mockResolvedValue([own, partner, unassigned]);
  vi.mocked(getRoleMap).mockResolvedValue({});
  vi.mocked(loadNewContentData).mockResolvedValue(data);
});

describe("Kampagne · Charaktere", () => {
  it("prüft die Berechtigung vor dem Laden der Charaktere und des Formulars", async () => {
    vi.mocked(requireNonGuest).mockRejectedValueOnce(new Error("FORBIDDEN"));

    await expect(CampaignCharactersPage()).rejects.toThrow("FORBIDDEN");
    expect(getCharacterListItems).not.toHaveBeenCalled();
    expect(loadNewContentData).not.toHaveBeenCalled();
  });

  it("verlinkt eigene, fremde und unzugewiesene Figuren auf den jeweiligen Bogen", async () => {
    render(await CampaignCharactersPage());

    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    for (const entry of [own, partner, unassigned]) {
      expect(screen.getByRole("link", { name: `Charakterbogen anzeigen für ${entry.name}` }))
        .toHaveAttribute("href", `/user/campaign/characters/${entry.slug}/sheet`);
    }
    expect(screen.getAllByRole("button", { name: /Gespräch starten/ })).toHaveLength(1);
    expect(loadNewContentData).toHaveBeenCalledWith(
      { id: 4 },
      [own],
      {},
      { dialogue: true, sessionPlan: false },
    );
  });

  it("öffnet das Gesprächsfenster mit dem ausgewählten Charakter", async () => {
    render(await CampaignCharactersPage());

    fireEvent.click(screen.getByRole("button", { name: "Gespräch starten mit Michael Burnham" }));

    const modal = within(screen.getByRole("dialog", { name: "Neues Gespräch beginnen" }));
    expect(await modal.findByText("Automatische Sicherung aktiv.")).toBeInTheDocument();
    expect(modal.getByRole("listbox", { name: "Gesprächspartner" })).toHaveValue(["c2"]);
    fireEvent.click(modal.getByRole("button", { name: "Schließen" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("heading", { name: "Charaktere", level: 1 })).toBeVisible();
  });
});
