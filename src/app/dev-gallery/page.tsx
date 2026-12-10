"use client";
import { useState } from "react";
import { notFound } from "next/navigation";
import {
  LcarsSwitch,
  LcarsSortSwitch,
  LcarsDataRow,
  LcarsAkteCard,
  type SortDir,
} from "@/components/lcars";
import DialoguePartnerMeta from "@/components/DialoguePartnerMeta";
import DialogueReservationMeta from "@/components/DialogueReservationMeta";
import DialogueLastAuthorMeta from "@/components/DialogueLastAuthorMeta";
import CharacterWizard from "@/app/user/characters/new/CharacterWizard";
import LearnedSpellsSection from "@/app/user/characters/[characterId]/LearnedSpellsSection";
import { TECHNOMAGE_SCHOOLS, TECHNOMAGE_SPELLS } from "@/lib/technomageSpellCatalog";
import CharacterSheetPreviewOverlay from "@/components/character/CharacterSheetPreviewOverlay";
import ManualEventForm from "@/components/timeline/ManualEventForm";
import { latestEventDate } from "@/lib/timelineTypes";
import PersonnelFileView from "@/components/character/PersonnelFileView";
import OnboardingChecklist from "@/components/OnboardingChecklist";
import TimelineView from "@/components/timeline/TimelineView";
import ArchiveEntryList from "@/app/archive/ArchiveEntryList";
import CharacterPage from "@/app/characters/CharacterPage";
import SettingsPanel from "@/app/_shared/SettingsPanel";
import ContentDetailHeader, {
  ContentChip,
  ContentChipList,
  ContentMetaValue,
} from "@/components/ContentDetailHeader";
import { CONTENT_TYPE_COLOR } from "@/lib/contentTypeFormat";
import MissionLogOverview from "@/app/chronologie/mission/MissionLogOverview";
import { ChronoPanel } from "@/components/timeline/ChronoCard";
import type { MissionLogListItem } from "@/types/missions";
import MarkdownEditor from "@/app/_shared/MarkdownEditor";
import PortraitPicker from "@/app/user/characters/_shared/PortraitPicker";
import { buildOnboardingSteps } from "@/lib/onboardingSteps";
import type { TimelineEvent } from "@/lib/timelineTypes";
import type { ArchiveEntryPreview } from "@/types/archive";
import type { CharacterListItem } from "@/lib/characters";
import { missionHref, missionLogHref } from "@/lib/contentRoutes";
import { DEFAULT_ADVANCEMENT_RULES } from "@/lib/advancement";
import { EMPTY_CHARACTER_STATS } from "@/lib/characterStats";
import type { Talent } from "@/lib/talentCatalog";
import type { Focus } from "@/lib/focusCatalog";
import type { CampaignRule } from "@/lib/campaignRuleTypes";
import type { MissionSynopsisBlock } from "@/lib/gameSessions";
import NewContentButtons from "@/app/user/content/NewContentButtons";
import type { NewContentData } from "@/app/user/content/newContentData";

const DEMO_SESSION_BLOCKS: MissionSynopsisBlock[] = [8, 7].map((day, index) => ({
  id: 7000 + day, sessionId: 42, missionSessionNumber: 1, missionBlockNumber: 2 - index,
  ingameDate: `2401-03-0${day}`, body: `Bericht vom ${day}. März.`,
  bodyHtml: `<p>Bericht vom ${day}. März.</p>`,
}));
const DEMO_DUPLICATE_DATE_BLOCKS: MissionSynopsisBlock[] = [1, 2].map((number) => ({
  id: 7100 + number,
  sessionId: 43,
  missionSessionNumber: 2,
  missionBlockNumber: number,
  ingameDate: "2401-03-10",
  body: `Eintrag ${number} vom selben Tag.`,
  bodyHtml: `<p>Eintrag ${number} vom selben Tag.</p>`,
}));
const DEMO_SESSION_EVENTS: TimelineEvent[] = DEMO_SESSION_BLOCKS.map((block) => ({
  id: `session:${block.id}`, sessionBlockId: block.id, date: block.ingameDate,
  title: `${block.ingameDate.slice(-2)}.03.2401`, category: "session", origin: "metadata",
  sourceType: "mission", sourceTitle: "Demo-Mission", people: [], detail: block.body,
  fullDetailHtml: block.bodyHtml, href: `${missionHref("demo-mission")}#mission-synopsis-${block.id}`,
}));

// Zwei Katalog-Talente reichen für die Auswahl im Werte-Schritt und für den
// Regeltext auf dem Spickzettel-Blatt — eines ohne, eines mit Voraussetzung.
const DEMO_TALENTS: Talent[] = [
  {
    id: 1,
    name: "Bold: Command",
    category: "general",
    requirement: null,
    description:
      "Beim Einsatz von Command darfst du einen zusätzlichen Würfel neu werfen.",
  },
  {
    id: 2,
    name: "Mental Discipline",
    category: "species",
    requirement: "Vulcan",
    description: "Vulcanische Geistesdisziplin gegen Furcht und Beeinflussung.",
  },
].map((talent) => ({ ...talent, isCustom: false }) as Talent);

// Dito für den Schwerpunkt-Katalog (siehe /gm/focuses).
const DEMO_FOCUSES: Focus[] = [
  { id: 1, name: "Astrophysics", discipline: "science", description: null },
  { id: 2, name: "Helm Operations", discipline: "conn", description: null },
  { id: 3, name: "Diplomacy", discipline: "command", description: null },
].map((focus) => ({ ...focus, isCustom: false }) as Focus);

// Und für die Hausregeln der Runde (siehe /gm/campaign).
const DEMO_RULES: CampaignRule[] = [
  {
    id: 1,
    name: "Kritische Erfolge",
    body: "Eine gewürfelte 1 zählt als zwei Erfolge — auch ohne passenden Schwerpunkt.",
    bodyHtml:
      "<p>Eine gewürfelte 1 zählt als <strong>zwei Erfolge</strong> — auch ohne passenden Schwerpunkt.</p>",
    sortOrder: 0,
  },
];

// Einstiegs-Schritte mit halbem Fortschritt (siehe /willkommen): Passwort und
// Charakter erledigt, der Rest offen.
const DEMO_ONBOARDING = buildOnboardingSteps({
  hasPassword: true,
  characterCount: 1,
  lockedCharacterCount: 0,
  logCount: 0,
});

// Die GM-Aktionen aus „Neue Inhalte“ — im E2E-Test ohne Login und Datenbank
// prüfbar, weil nur die Interaktionen mit den Formularfenstern wichtig sind.
const DEMO_GM_NEW_CONTENT: NewContentData = {
  userId: 1,
  missionLog: null,
  dialogue: null,
  mission: { defaultStartedAt: null, characters: [] },
  event: null,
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
};

// Sechs Ereignisse der Chronologie über zwei Jahre: genug für die
// Jahresleiste, die Monats-Trenner, je ein Beispiel der drei Herkünfte
// (gepflegte Angabe, Marke im Text, frühere Modellableitung) — und für beide
// Umfänge, denn zwei davon sind Missionsstarts (die Vorgabe-Ansicht) und
// eines ist ein Missionsende, das dort NICHT erscheinen darf.
const DEMO_TIMELINE: TimelineEvent[] = [
  {
    id: "mission:erste:start",
    date: "2401-03-05",
    title: "Erste Mission",
    detail: "Beginn des Einsatzes.",
    category: "mission",
    origin: "metadata",
    sourceType: "mission",
    sourceTitle: "Erste Mission",
    href: missionHref("erste-mission"),
    people: ["Tuvok", "Kira"],
    phase: "start",
  },
  {
    id: "mission:zweite:start",
    date: "2401-06-12",
    title: "Zweite Mission",
    detail: "Beginn des Einsatzes.",
    category: "mission",
    origin: "metadata",
    sourceType: "mission",
    sourceTitle: "Zweite Mission",
    href: missionHref("zweite-mission"),
    people: ["Kira"],
    phase: "start",
  },
  {
    id: "mission:erste:end",
    date: "2401-03-20",
    title: "Erste Mission",
    detail: "Abschluss des Einsatzes.",
    category: "mission",
    origin: "metadata",
    sourceType: "mission",
    sourceTitle: "Erste Mission",
    href: missionHref("erste-mission"),
    people: ["Tuvok", "Kira"],
    phase: "end",
  },
  {
    id: "mission_log:log-1:marker-1",
    date: "2401-03-07",
    title: "Erstkontakt mit der Sonde",
    detail: null,
    category: "discovery",
    origin: "marker",
    sourceType: "mission_log",
    sourceTitle: "Log Eins",
    href: `${missionLogHref("erste-mission", "log-1")}#timeline-1`,
    people: ["Tuvok"],
  },
  {
    id: "inferred:1",
    date: "2401-03-09",
    title: "Zwischenfall im Maschinenraum",
    detail: "Zwei Tage später kam es zu einem Zwischenfall.",
    category: "conflict",
    origin: "inferred",
    sourceType: "mission_log",
    sourceTitle: "Log Eins",
    href: missionLogHref("erste-mission", "log-1"),
    people: [],
  },
  {
    id: "character:tuvok:birth",
    date: "2364-05-11",
    title: "Tuvok geboren",
    detail: null,
    category: "character",
    origin: "metadata",
    sourceType: "character",
    sourceTitle: "Tuvok",
    href: "/characters/tuvok",
    people: ["Tuvok"],
  },
  // Ein Gespräch ohne In-Story-Datum: die Chronologie ist seit dem Umzug aus
  // dem Charaktere-Bereich die Übersicht der Gespräche, also gehört es dazu —
  // als Gruppe „Ohne Datum" am Ende (siehe sortEvents in timelineTypes.ts).
  {
    id: "archive_entry:schichtwechsel:date",
    date: null,
    title: "Schichtwechsel auf Deck 9",
    detail: "Ein Gespräch ohne gepflegtes Datum.",
    category: "dialogue",
    origin: "metadata",
    sourceType: "archive_entry",
    sourceTitle: "Schichtwechsel auf Deck 9",
    href: "/characters/dialogues/schichtwechsel-auf-deck-9",
    people: ["Kira"],
  },
];

// Attrappen-Charaktere: je Status einer, einmal mit vollen Angaben (Rang,
// Spezies, Zugehörigkeit, Spieler) und einmal fast leer — mehr braucht die
// Karte nicht, um alle ihre Zeilen zu zeigen.
const DEMO_CHARACTERS: CharacterListItem[] = [
  {
    id: 1,
    slug: "tuvok",
    name: "Tuvok",
    status: "active",
    player_id: null,
    is_draft: false,
    updated_at: "2401-06-12",
    // Eine Figur MIT Bild: auf der echten Seite das Portrait bzw. das erste
    // hochgeladene Bild, hier ein Symbol aus /public (die Galerie hat keine
    // Datenbank). Die beiden anderen bleiben ohne Bild — so steht in der
    // Galerie beides nebeneinander: mit Vorschaubild und ohne (ohne Bild
    // wird kein Platzhalter gezeigt).
    thumbnail: "/icons/icon-192.png",
    thumbnailCrop: null,
    metadata: {
      rank: "Lieutenant Commander",
      species: ["Vulkanier"],
      homeworld: "Vulcan",
      age: null,
      dateOfBirth: "2364-05-11",
      affiliation: {
        ships: ["USS Aurora"],
        factions: ["Sternenflotte"],
        division: "command",
      },
      player: "Dominic",
      tags: [],
      aliases: [],
      generation: [1],
    },
  },
  {
    id: 2,
    slug: "kira",
    name: "Kira Nerys",
    status: "retired",
    player_id: null,
    is_draft: false,
    updated_at: "2401-03-20",
    thumbnail: null,
    thumbnailCrop: null,
    metadata: {
      rank: "Commander",
      species: ["Bajoraner"],
      homeworld: null,
      age: null,
      dateOfBirth: null,
      affiliation: null,
      player: null,
      tags: [],
      aliases: [],
      generation: [1, 2],
    },
  },
  {
    id: 3,
    slug: "shran",
    name: "Thy'lek Shran",
    status: "deceased",
    player_id: null,
    is_draft: false,
    updated_at: "2400-11-02",
    thumbnail: null,
    thumbnailCrop: null,
    metadata: {
      rank: null,
      species: ["Andorianer"],
      homeworld: "Andor",
      age: null,
      dateOfBirth: null,
      affiliation: null,
      player: null,
      tags: [],
      aliases: [],
      generation: [2],
    },
  },
];

// Attrappen-Einträge der Datenbank: je Kategorie eine andere Farbe, einmal
// mit Kurzfassung/Attributen/Tags und einmal ohne — mehr braucht die Karte
// nicht, um alle ihre Zeilen zu zeigen.
const DEMO_ARCHIVE: ArchiveEntryPreview[] = [
  {
    id: 1,
    ownerUserId: null,
    isDraft: false,
    slug: "andor",
    title: "Andor",
    category: "location",
    tags: ["Eiswelt", "Föderation"],
    // Ein Eintrag MIT Bild, die beiden anderen ohne — so steht in der Galerie
    // beides nebeneinander (ohne Bild kein Platzhalter).
    thumbnail: "/icons/icon-192.png",
    metadata: {
      summary: "Der Heimatplanet der Andorianer, ein Eismond im Kuiper-Gürtel.",
      aliases: [],
      attributes: [
        { label: "System", value: "Procyon" },
        { label: "Status", value: "Mitglied" },
      ],
      characters: [],
      missions: [],
      setting: null,
      logDate: null,
      participants: [],
      location: null,
    },
  },
  {
    id: 2,
    ownerUserId: null,
    isDraft: false,
    slug: "shran",
    title: "Thy'lek Shran",
    category: "npc",
    tags: [],
    thumbnail: null,
    metadata: {
      summary: null,
      aliases: [],
      attributes: [{ label: "Spezies", value: "Andorianer" }],
      characters: [],
      missions: [],
      setting: null,
      logDate: null,
      participants: [],
      location: null,
    },
  },
  {
    id: 3,
    ownerUserId: null,
    isDraft: false,
    slug: "obsidianischer-orden",
    title: "Obsidianischer Orden",
    category: "faction",
    tags: ["Geheimdienst"],
    thumbnail: null,
    metadata: {
      summary: "Der cardassianische Geheimdienst — offiziell aufgelöst.",
      aliases: [],
      attributes: [],
      characters: [],
      missions: [],
      setting: null,
      logDate: null,
      participants: [],
      location: null,
    },
  },
];



// Nur für lokale Playwright-E2E-Läufe (next dev) — testet Layout-Details
// (Switch-Trenner/-Hintergrund, DataRow-Pillen-Breiten), die jsdom
// grundsätzlich nicht prüfen kann, weil dort kein echtes Boxmodell berechnet
// wird. In echten Deployments nicht buildbar/erreichbar.
if (process.env.NODE_ENV === "production") notFound();

const DEMO_MISSION_LOGS: MissionLogListItem[] = [
  {
    id: 1,
    slug: "erster-kontakt",
    title: "Erster Kontakt",
    session_nr: 1,
    log_date: "2400-09-15",
    author_name: "T'Lara",
    author_slug: "t-lara",
    ownerUserId: null,
    isDraft: false,
  },
  {
    id: 2,
    slug: "rueckzug",
    title: "Rückzug vom Orbit",
    session_nr: 2,
    log_date: "2400-09-22",
    author_name: "Marcus Hale",
    author_slug: "marcus-hale",
    ownerUserId: null,
    isDraft: false,
  },
  {
    id: 3,
    slug: "nachspiel",
    title: "Nachspiel auf der Krankenstation",
    session_nr: 3,
    log_date: "2400-10-02",
    author_name: "T'Lara",
    author_slug: "t-lara",
    ownerUserId: null,
    isDraft: false,
  },
];

export default function DevGalleryPage() {
  const [twoOption, setTwoOption] = useState<"a" | "b">("a");
  const [fiveOption, setFiveOption] = useState<"1" | "2" | "3" | "4" | "5">(
    "1",
  );
  const [longOption, setLongOption] = useState<"flowing" | "cards">("flowing");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [longSortKey, setLongSortKey] = useState<"category" | "title">(
    "category",
  );
  const [longSortDir, setLongSortDir] = useState<SortDir>("asc");
  const [sortKey, setSortKey] = useState<"name">("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <article className="mb-[10px] lcars-wide-column">
      <h1>Dev Gallery</h1>

      <section
        id="new-content-gm-actions"
        className="flex flex-col gap-[8px] mb-[24px]"
      >
        <h2 className="lcars-text">Neue Inhalte: GM-Aktionen</h2>
        <NewContentButtons data={DEMO_GM_NEW_CONTENT} show={[]} />
      </section>

      <section id="switch-two" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Switch (2 Optionen)</h2>
        <LcarsSwitch
          options={[
            { key: "a", label: "Option A" },
            { key: "b", label: "Option B" },
          ]}
          active={twoOption}
          onChange={setTwoOption}
        />
      </section>

      <section id="switch-five" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Switch (5 Optionen, ungerade Anzahl)</h2>
        <LcarsSwitch
          options={[
            { key: "1", label: "1" },
            { key: "2", label: "2" },
            { key: "3", label: "3" },
            { key: "4", label: "4" },
            { key: "5", label: "5" },
          ]}
          active={fiveOption}
          onChange={setFiveOption}
        />
      </section>

      {/* Die längsten Beschriftungen, die in der App wirklich vorkommen —
          hier, damit der Umbruch-Test (e2e/dev-gallery.spec.ts) sie auf
          schmalen Viewports messen kann, ohne die echten Seiten (Login +
          Datenbank) zu brauchen. */}
      <section id="switch-long" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Switch (lange Beschriftungen)</h2>
        <LcarsSwitch
          options={[
            { key: "flowing" as const, label: "Fließtext" },
            { key: "cards" as const, label: "Karten-Ansicht" },
          ]}
          active={longOption}
          onChange={setLongOption}
        />
      </section>

      {/* Der SortSwitch mit langer Beschriftung: Hier kommt zum Text noch der
          Richtungs-Pfeil in der Pille dazu (siehe SortSwitch.tsx) — der
          engste Fall der App ("Meine Inhalte", /user/content). */}
      <section id="sort-switch-long" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">SortSwitch (lange Beschriftungen)</h2>
        <LcarsSortSwitch
          className="mission-sort"
          options={[
            { key: "category" as const, label: "Kategorie" },
            { key: "title" as const, label: "Alphabetisch" },
          ]}
          sortKey={longSortKey}
          sortDir={longSortDir}
          onChange={(key, dir) => {
            setLongSortKey(key);
            setLongSortDir(dir);
          }}
        />
      </section>

      {/* Derselbe Switch in der zweispaltigen Gitter-Variante der Suche
          (.search-type-filter) — dort sind die Beschriftungen um die
          Trefferzahl länger und die Spalten halb so breit. */}
      <section id="switch-type-filter" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Switch (Typ-Filter der Suche)</h2>
        <LcarsSwitch
          className="search-type-filter"
          options={[
            { key: "all", label: "Alle (128)" },
            { key: "character", label: "Charaktere (24)" },
            { key: "mission", label: "Missionen (31)" },
            { key: "log", label: "Logs (48)" },
            { key: "archive", label: "Datenbank (17)" },
            { key: "dialogue_message", label: "Gesagtes (8)" },
            { key: "saved", label: "Gespeichert (12)" },
          ]}
          active={typeFilter}
          onChange={setTypeFilter}
        />
      </section>

      <section className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">SortSwitch</h2>
        <LcarsSortSwitch
          options={[{ key: "name", label: "Name" }]}
          sortKey={sortKey}
          sortDir={sortDir}
          onChange={(key, dir) => {
            setSortKey(key);
            setSortDir(dir);
          }}
        />
      </section>

      {/* Der Anlege-Assistent (/user/characters/new) mit Attrappen-Daten:
          Die echte Seite braucht Login und Datenbank, die Schritt-Navigation
          und der Werte-Editor sind aber reine Client-Logik. */}
      <section
        id="character-wizard"
        className="flex flex-col gap-[8px] mb-[24px]"
      >
        <h2 className="lcars-text">Charakter-Assistent</h2>
        <CharacterWizard
          userId={1}
          rules={DEFAULT_ADVANCEMENT_RULES}
          talents={DEMO_TALENTS}
          focuses={DEMO_FOCUSES}
          campaignRules={DEMO_RULES}
          ingameYear={2241}
          ruleModules={[]}
        />
      </section>

      <section className="mb-[24px]">
        <LearnedSpellsSection
          learnedSpellIds={["armour-lesser", "armour", "armour-greater"]}
          primarySchool="defence"
          weakSchools={["elements", "conjuration", "healing"]}
          spells={[...TECHNOMAGE_SPELLS]}
          schools={TECHNOMAGE_SCHOOLS.map((school) => ({ ...school }))}
        />
      </section>

      <section
        id="character-sheet-preview"
        className="flex flex-col gap-[8px] mb-[24px]"
      >
        <h2 className="lcars-text">Bogen-Vorschau</h2>
        <button
          type="button"
          id="open-sheet-preview"
          className="lcars-pill-btn"
          onClick={() => setPreviewOpen(true)}
        >
          Vorschau öffnen
        </button>
        {previewOpen && (
          <CharacterSheetPreviewOverlay
            input={{
              characterName: "Demo Charakter",
              rank: "Lieutenant",
              species: "Vulkanier",
              portrait: null,
              stats: {
                ...EMPTY_CHARACTER_STATS,
                talents: ["Mental Discipline"],
              },
              bioHtml: "<p>Geboren auf Vulkan.</p>",
              talents: DEMO_TALENTS,
              campaignRules: DEMO_RULES,
            }}
            downloadUrl="/api/export/character-sheet?id=1"
            onClose={() => setPreviewOpen(false)}
          />
        )}
      </section>

      {/* Der Bogen als reine Ansicht (siehe /characters/[slug]/sheet). Die
          Kästchen für Entschlossenheit und Stress sind hier prüfbar, ohne
          dass es einen Charakter in der Datenbank gäbe — und genau sie muss
          das PDF nachzeichnen (CharacterSheetPdfDocument.tsx). */}
      <section id="personnel-file" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Charakterbogen (Ansicht)</h2>
        <PersonnelFileView
          characterName="Demo Charakter"
          rank="Lieutenant"
          species="Vulkanier"
          portrait={null}
          dateOfBirth="2215-05-20"
          ingameYear={2241}
          expandable={false}
          stats={{
            ...EMPTY_CHARACTER_STATS,
            determination: 2,
            attributes: { ...EMPTY_CHARACTER_STATS.attributes, fitness: 9 },
            values: ["Logik zuerst"],
          }}
        />
      </section>

      <section
        id="onboarding-checklist"
        className="flex flex-col gap-[8px] mb-[24px]"
      >
        <h2 className="lcars-text">Erste Schritte</h2>
        <OnboardingChecklist steps={DEMO_ONBOARDING} />
      </section>

      {/* Der gemeinsame Kopf aller Content-Detailseiten. Die echten Seiten
          (/chronologie/mission/…, /archive/…, /characters/dialogues/…)
          brauchen eine Datenbank, die es in der E2E-Umgebung bewusst nicht
          gibt — hier ist er ohne DB prüfbar. */}
      <section
        id="content-detail-header"
        className="flex flex-col gap-[8px] mb-[24px]"
      >
        <h2 className="lcars-text">ContentDetailHeader</h2>
        <ContentDetailHeader
          title="Zwischenfall auf Deneb IV"
          rows={[
            {
              label: "Status",
              children: (
                <ContentChip
                  color="var(--lcars-tertiary)"
                  title="Abgeschlossen"
                />
              ),
            },
            {
              label: "Zeitraum",
              children: (
                <ContentMetaValue>15.09.2400 – 02.10.2400</ContentMetaValue>
              ),
            },
            {
              label: "Teilnehmer",
              children: (
                <ContentChipList>
                  <ContentChip
                    href="/characters/demo-eins"
                    color={CONTENT_TYPE_COLOR.character}
                    title="T'Lara"
                  />
                  <ContentChip
                    href="/characters/demo-zwei"
                    color={CONTENT_TYPE_COLOR.character}
                    title="Marcus Hale"
                  />
                  <ContentChip color="var(--lcars-ink-dim)" title="Unbekannt" />
                </ContentChipList>
              ),
            },
          ]}
        />
      </section>

      <section id="open-dialogue-card" className="mb-[24px]">
        <LcarsAkteCard
          href="/dialogues/demo-offenes-gespraech"
          color="var(--lcars-senary)"
          title="Gespräch in der Krankenstation"
          meta={
            <>
              <DialoguePartnerMeta names={["Kira", "Quark"]} />
              <DialogueLastAuthorMeta characterName="Tuvok" />
              <DialogueReservationMeta holderName="Jean-Luc Picard" />
            </>
          }
        />
      </section>

      {/* Die Zusammenfassung der Missionsseite: dasselbe ChronoPanel wie auf
          den Missions-Karten der Chronologie, aber als deutlich sichtbarer
          Schalter (eigene Fläche, Dreieck, „Einblenden"/„Ausblenden"). */}
      <section
        id="synopsis-panel"
        className="flex flex-col gap-[8px] mb-[24px]"
      >
        <h2 className="lcars-text">ChronoPanel (Zusammenfassung)</h2>
        <ChronoPanel
          label="Zusammenfassung"
          open
          className="mission-synopsis-panel"
        >
          <div className="mission-body lcars-text">
            <p>
              Der Einsatz begann mit einem Notruf aus dem Deneb-System und
              endete zwei Wochen später mit der Bergung der Sonde.
            </p>
          </div>
        </ChronoPanel>
      </section>

      {/* Die Logbuch-Übersicht einer Mission — dieselbe Zeile/Karte wie
          Chronologie und Datenbank. Die echte Seite braucht eine Datenbank,
          die es in der E2E-Umgebung bewusst nicht gibt. */}
      <section
        id="mission-log-overview"
        className="flex flex-col gap-[8px] mb-[24px]"
      >
        <h2 className="lcars-text">MissionLogOverview</h2>
        <MissionLogOverview
          missionSlug="demo-mission"
          missionTitle="Demo-Mission"
          fullSynopsisHtml={null}
          logs={DEMO_MISSION_LOGS}
          synopsisBlocks={[]}
          canCreateLog
        />
      </section>

      <section id="settings-panel" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">SettingsPanel</h2>
        <SettingsPanel title="Nebeneinander" hint="Kopfzeile als Zeile" badge="3">
          <p className="lcars-text">Inhalt des Panels.</p>
        </SettingsPanel>
        <SettingsPanel
          title="Gestapelt"
          hint="Kopfzeile untereinander"
          badge="3"
          stacked
        >
          <p className="lcars-text">Inhalt des Panels.</p>
        </SettingsPanel>
      </section>

      <section
        id="markdown-editor"
        className="flex flex-col gap-[8px] mb-[24px]"
      >
        <h2 className="lcars-text">Markdown-Editor (10 Zeilen)</h2>
        {/* Mit dem Kalender-Knopf: derselbe Editor wie an den Textfeldern
            der vier Inhaltsarten (siehe TimelineMarkerButton.tsx). */}
        <MarkdownEditor
          id="demo-markdown"
          rows={10}
          defaultValue="**Text**"
          timelineMarker
        />
      </section>

      {/* Die Chronologie (/chronologie) mit Attrappen-Ereignissen: die echte
          Seite braucht die Datenbank und die Sichtbarkeit des Betrachters. */}
      <section id="timeline" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Chronologie</h2>
        {/* Das Eintragen-Fenster gehört zur Chronologie: auf der echten Seite
            steht der Knopf darüber, für alle mit `content.create`. Hier mit
            demselben Datum vorbelegt, das die Attrappen-Ereignisse als
            jüngstes führen. */}
        <ManualEventForm
          defaultDate={latestEventDate(DEMO_TIMELINE)}
          characters={[
            { id: 1, name: "Tuvok" },
            { id: 2, name: "Kira" },
          ]}
        />
        <TimelineView events={DEMO_TIMELINE} />
      </section>

      <section id="timeline-sessions" className="mb-[24px]">
        <h2 className="lcars-text">Session-Chronologie</h2>
        <TimelineView events={DEMO_SESSION_EVENTS} initialScope="sessions" />
      </section>
      <section id="mission-session-panels" className="mb-[24px]">
        <MissionLogOverview missionSlug="session-panels-demo" missionTitle="Demo-Mission"
          logs={DEMO_MISSION_LOGS} synopsisBlocks={DEMO_SESSION_BLOCKS} canCreateLog={false}
          fullSynopsisHtml="<h2>Synopsis 2401-03-08</h2><p>Veraltete Fassung</p>" />
      </section>
      <section id="mission-synopsis-same-date" className="mb-[24px]">
        <MissionLogOverview
          missionSlug="same-date-demo"
          missionTitle="Demo-Mission"
          fullSynopsisHtml={null}
          logs={[]}
          synopsisBlocks={DEMO_DUPLICATE_DATE_BLOCKS}
          canCreateLog={false}
        />
      </section>

      {/* Die Datenbank (/archive) mit Attrappen-Einträgen: sie trägt seit der
          Zusammenlegung dieselbe Zeile und dieselbe Karte wie die Chronologie
          darüber (ChronoRow/ChronoCard) — hier nebeneinander zu sehen. */}
      <section id="archive-list" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Datenbank</h2>
        <ArchiveEntryList entries={DEMO_ARCHIVE} />
      </section>

      {/* Die Charakterliste (/characters) mit Attrappen-Figuren: sie trägt
          seit der Zusammenlegung dieselbe Zeile und Karte, nur steht über
          jeder Gruppe der Status statt eines Monats oder Buchstabens. */}
      <section id="character-list" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Charaktere</h2>
        <CharacterPage characters={DEMO_CHARACTERS} canCreate />
      </section>

      {/* Portrait wählen und zuschneiden (Stammdaten der eigenen
          Charakterseite). Die echte Seite braucht Login und Datenbank; die
          Komponente selbst ist reine Client-Logik. */}
      <section id="portrait-picker" className="flex flex-col gap-[8px] mb-[24px]">
        <h2 className="lcars-text">Portrait-Zuschnitt</h2>
        <PortraitPicker idPrefix="gallery" />
      </section>

      <section className="flex flex-col gap-[10px]">
        <h2 className="lcars-text">DataRow</h2>
        <LcarsDataRow value="01" label="Erste Zeile" />
        <LcarsDataRow value="02" label="Zweite Zeile" href="/dev-gallery" />
      </section>
    </article>
  );
}
