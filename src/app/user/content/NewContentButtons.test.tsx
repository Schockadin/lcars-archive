import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import NewContentButtons from "./NewContentButtons";
import type { NewContentData } from "./newContentData";

// Die Formulare ziehen ihre Server-Actions und damit die Datenschicht
// nach — geprüft wird hier, WELCHES Formular ein Knopf öffnet, nicht dessen
// Inhalt (gleiches Muster wie MissionSynopsis.test.tsx).
vi.mock("@/app/user/mission-logs/new/NewMissionLogForm", () => ({
  default: () => <div data-testid="form-missionLog" />,
}));
vi.mock("@/app/user/dialogues/new/CreateDialogueForm", () => ({
  default: () => <div data-testid="form-dialogue" />,
}));
vi.mock("@/app/user/archive/new/NewArchiveEntryForm", () => ({
  default: ({ initialCategory }: { initialCategory?: string }) => (
    <div data-testid="form-archive" data-category={initialCategory} />
  ),
}));
vi.mock("@/app/user/missions/new/NewMissionForm", () => ({
  default: () => <div data-testid="form-mission" />,
}));
vi.mock("@/app/gm/sessions/PlannedSessionManager", () => ({
  CreatePlannedSessionModal: ({ onClose }: { onClose: () => void }) => (
    <div role="dialog" aria-label="Session planen">
      <button type="button" onClick={onClose}>Schließen</button>
    </div>
  ),
}));
vi.mock("@/components/timeline/ManualEventForm", () => ({
  default: ({
    defaultDate,
    characters,
  }: {
    defaultDate: string | null;
    characters: { id: number; name: string }[];
  }) => (
    <button
      type="button"
      data-testid="form-event"
      data-date={defaultDate ?? ""}
      data-characters={characters.length}
      className="lcars-pill-btn"
      aria-label="Neues Event"
    >
      Neues Event
    </button>
  ),
}));

vi.mock("@/app/user/notes/NewNoteButton", () => ({
  default: () => <button type="button" className="lcars-pill-btn">Neue Notiz</button>,
}));

function data(overrides: Partial<NewContentData> = {}): NewContentData {
  return {
    userId: 1,
    missionLog: {
      ownCharacters: [{ id: 1, slug: "tuvok", name: "Tuvok" }],
      missions: [{ slug: "deneb", title: "Deneb" }],
      defaultSessionNr: 3,
      defaultLogDate: "2400-01-01",
    },
    dialogue: {
      ownCharacters: [{ id: 1, slug: "tuvok", name: "Tuvok" }],
      partnerCharacters: [],
      npcs: [],
      canPlayNpcs: false,
      gms: [],
      locations: [],
      defaultLogDate: "2400-01-01",
    },
    mission: { defaultStartedAt: "2400-01-01", characters: [] },
    event: {
      defaultDate: "2400-01-01",
      characters: [{ id: 2, name: "Seven" }],
    },
    ...overrides,
  };
}

describe("NewContentButtons", () => {
  it("öffnet jeden Inhaltstyp in einem Fenster statt auf einer eigenen Seite", () => {
    render(<NewContentButtons data={data()} />);

    // Vorher waren es Links auf /user/mission-logs/new & Co. — die Seiten
    // gibt es weiterhin, hier führt der Weg aber nicht mehr weg von der Liste.
    expect(screen.queryByRole("link")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Neuer Missionslog" }));
    expect(
      screen.getByRole("button", { name: "Neuer Missionslog" }),
    ).toHaveClass("lcars-pill-btn");
    expect(screen.getByRole("dialog")).toHaveAttribute(
      "aria-label",
      "Neuen Missionslog anlegen",
    );
    expect(screen.getByTestId("form-missionLog")).toBeInTheDocument();
  });

  it("öffnet das Gesprächsformular auch ohne vorgewählten Partner", () => {
    render(<NewContentButtons data={data()} />);

    fireEvent.click(screen.getByRole("button", { name: "Neues Gespräch" }));

    expect(screen.getByRole("dialog", { name: "Neues Gespräch beginnen" })).toBeVisible();
    expect(screen.getByTestId("form-dialogue")).toBeInTheDocument();
  });

  it("legt einen NPC im Datenbank-Formular mit vorgewählter Kategorie an", () => {
    render(<NewContentButtons data={data()} />);

    fireEvent.click(screen.getByRole("button", { name: "Neuer NPC" }));

    expect(screen.getByTestId("form-archive")).toHaveAttribute(
      "data-category",
      "npc",
    );
  });

  it("reicht Datum und Figuren an das gemeinsame Event-Formular durch", () => {
    render(<NewContentButtons data={data()} />);

    expect(screen.getByRole("button", { name: "Neues Event" })).toHaveClass(
      "lcars-pill-btn",
    );
    expect(screen.getByTestId("form-event")).toHaveAttribute(
      "data-date",
      "2400-01-01",
    );
    expect(screen.getByTestId("form-event")).toHaveAttribute(
      "data-characters",
      "1",
    );
  });

  it("schließt das Fenster wieder", () => {
    render(<NewContentButtons data={data()} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Neuer Datenbank-Eintrag" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Schließen" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("zeigt nur die Knöpfe, für die es auch ein Formular gibt", () => {
    // Ohne eigenen veröffentlichten Charakter kein Log, ohne Spielleitung
    // keine Mission — die Seite reicht dann gar keine Daten dafür durch.
    render(
      <NewContentButtons
        data={data({
          missionLog: null,
          dialogue: null,
          mission: null,
          event: null,
          sessionPlan: null,
        })}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Neuer Missionslog" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Neues Gespräch" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Neue Mission" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Neues Event" })).toBeNull();
    // Datenbank-Einträge darf jeder eingeloggte User anlegen.
    expect(
      screen.getByRole("button", { name: "Neuer Datenbank-Eintrag" }),
    ).toBeInTheDocument();
  });

  // Das Dashboard reicht hier durch, welche Knöpfe dort eingeschaltet sind
  // (siehe src/lib/dashboardSections.ts) — „Meine Inhalte" reicht nichts
  // durch und zeigt weiterhin alle.
  it("zeigt mit `show` nur die verlangten Knöpfe", () => {
    render(
      <NewContentButtons
        data={data({ mission: null })}
        show={["archiveEntry", "npc"]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Neuer Datenbank-Eintrag" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Neuer NPC" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Neuer Missionslog" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Neues Gespräch" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Neue Mission" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Neues Event" })).toBeNull();
  });

  // `show` erlaubt, es ersetzt die Prüfung nicht: Ein Knopf ohne Formular
  // bleibt weg, auch wenn er ausdrücklich verlangt wurde.
  it("zeigt auch mit `show` keinen Knopf ohne Formular", () => {
    render(
      <NewContentButtons
        data={data({ missionLog: null })}
        show={["missionLog", "npc"]}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Neuer Missionslog" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Neuer NPC" }),
    ).toBeInTheDocument();
  });

  it("bietet Mission und Termin für GMs unabhängig von der Dashboard-Auswahl an", () => {
    render(
      <NewContentButtons
        data={data({
          sessionPlan: {
            characters: [],
            missions: [],
            missionCharacters: [],
            defaultMissionStartedAt: null,
            sessionDefaults: {
              weekday: 0,
              weekParity: "odd",
              time: "16:00",
              location: "David",
            },
          },
        })}
        show={[]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Neue Mission" }));
    expect(
      screen.getByRole("dialog", { name: "Neue Mission anlegen" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("form-mission")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Schließen" }));

    fireEvent.click(screen.getByRole("button", { name: "Termin anlegen" }));
    expect(
      screen.getByRole("dialog", { name: "Session planen" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Schließen" }));
    expect(screen.queryByRole("dialog", { name: "Session planen" })).toBeNull();
  });

  // Die beschrifteten Knöpfe liegen in der gemeinsamen Button-Leiste.
  it("ordnet die beschrifteten Aktionen in der gemeinsamen Leiste an", () => {
    const { container } = render(<NewContentButtons data={data()} />);

    expect(
      container.querySelector(".lcars-btn-row"),
    ).not.toBeNull();
    expect(screen.queryByRole("link", { name: "Import" })).toBeNull();
  });

  it("bietet keinen Knopf für einen neuen Charakter", () => {
    // Charaktere entstehen im Assistenten unter /user/characters — er führt
    // über mehrere Schritte und gehört nicht in ein Fenster.
    render(<NewContentButtons data={data()} />);

    expect(screen.queryByText(/Charakter/)).toBeNull();
  });
});
