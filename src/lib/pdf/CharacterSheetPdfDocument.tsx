// PDF-Fassung des Charakterbogens zum Ausdrucken: Blatt 1 ist der gedruckte
// Bogen mit den eingesetzten Werten, Blatt 2 der Talent- und Spell-Spickzettel, Blatt 3
// die Regeln (Kernregeln und Hausregeln der Runde), Blatt 4 die Biografie —
// dieselben Blätter, die die Vorschau auf der Charakterseite zeigt
// (CharacterSheetPreview.tsx).
//
// Talente und Regeln standen einmal auf einem Blatt. Getrennt, weil sie
// Verschiedenes sind: die Talente gehören diesem Charakter, die Regeln gelten
// für alle am Tisch — als eigenes Blatt lässt sich der Regelteil einmal
// ausdrucken und in die Mitte legen.
//
// Wie beim Content-Export (ContentPdfDocument.tsx) mit @react-pdf/renderer —
// eine reine Node-Bibliothek ohne Chromium, läuft dadurch auf Netlify
// Functions. Die Bogen-Grafik liegt als eingebettetes PNG bei
// (personnelFileArt.ts).
//
// Maßstab: der Bogen ist 816×1056 CSS-Pixel groß, also genau 8,5×11 Zoll bei
// 96 dpi — dasselbe Blatt wie das PDF-Format „Letter" (612×792 pt). Alle Maße
// der Bildschirm-Vorlage (personnelFileLayout.ts) gelten hier deshalb
// unverändert, nur mit PT_PER_PX multipliziert.
/* eslint-disable jsx-a11y/alt-text -- <Image> ist hier die PDF-Primitive von
   @react-pdf/renderer, kein <img>: sie kennt kein alt-Attribut. */
import {
  Document,
  Page,
  Text,
  View,
  Image,
  Svg,
  Defs,
  ClipPath,
  Polygon,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { toPdfBlocks } from "./markdownBlocks";
import {
  SHEET_BLUE,
  SHEET_BLUE_DIM,
  SHEET_BLUE_FADED,
  SHEET_INK,
  Spans,
} from "./sheetTheme";
import {
  ATTRIBUTE_BOXES,
  DEPARTMENT_BOXES,
  DETERMINATION_POINTS,
  HEAD_BOXES,
  HEAD_REDESIGN_BACKGROUND,
  HEAD_REDESIGN_FIELDS,
  LIST_BOXES,
  PHOTO_BOX,
  RESISTANCE_BOX,
  STRESS_POINTS,
  STRESS_VALUE_BOX,
  type Box,
  type Point,
} from "@/lib/personnelFileLayout";
import {
  ATTRIBUTE_FIELDS,
  DEPARTMENT_FIELDS,
  EXPERIENCE_OPTIONS,
  computeStress,
} from "@/lib/characterStats";
import {
  parseTalentEntry,
  talentCategoryLabel,
  type Talent,
} from "@/lib/talentCatalog";
import type { CharacterStats } from "@/types/characterStats";
import type { CharacterAppearance } from "@/types/character";
import { characterAppearanceLines } from "@/lib/characterAppearance";
import { formatDateOfBirth, inferAgeFromDateOfBirth } from "@/lib/campaignFormat";
import {
  DEFAULT_CROP,
  pdfCropBox,
  type PortraitCrop,
} from "@/lib/portraitCrop";
import { PERSONNEL_FILE_ART_PNG } from "./personnelFileArt";
import { CORE_RULES } from "@/lib/coreRules";
import { getRoleBonusEntries, getRoleLabel, getSpeciesListLabel } from "@/lib/sta2eCharacterOptions";
import { careerEventTitle } from "@/lib/sta2eCareerEvents";
import type { CampaignRule } from "@/lib/campaignRuleTypes";
import type { RuleModuleDefinition } from "@/lib/ruleModuleTypes";
import {
  getTechnomageSchool,
  getTechnomageSpell,
  isTechnomageRole,
  technomageSpellDetails,
} from "@/lib/technomageSpellCatalog";
import {
  effectiveTechnomagePowerPoints,
  technomageKnownSpellLimit,
  technomageLevelFromAp,
  technomagePowerPointMaximum,
} from "@/lib/technomageSpellRules";

const PT_PER_PX = 0.75;
const PAGE_WIDTH = 816 * PT_PER_PX;
const PAGE_HEIGHT = 1056 * PT_PER_PX;

// Farben des gedruckten Bogens — sie stehen in sheetTheme.tsx, weil die
// Missionsakte dieselbe Aufmachung trägt.
const INK = SHEET_INK;

// Markenzeile am Blattfuß — dieselbe wie auf dem gedruckten Bogen (Blatt 1),
// damit Spickzettel und Biografie erkennbar zum selben Dokument gehören.
const SHEET_FOOTER =
  "TM & © 2024 CBS Studios Inc. STAR TREK and related marks and logos " +
  "are trademarks of CBS Studios, Inc. All Rights Reserved.";

function pt(px: number): number {
  return px * PT_PER_PX;
}

function boxStyle(box: Box) {
  return {
    position: "absolute" as const,
    left: pt(box.left),
    top: pt(box.top),
    width: pt(box.width),
    height: pt(box.height),
  };
}

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    color: INK,
  },
  art: {
    position: "absolute",
    left: 0,
    top: 0,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
  },
  // Feldtext: dieselbe Position und derselbe Innenabstand wie am Bildschirm,
  // damit der Wert unter seiner gedruckten Beschriftung sitzt.
  field: {
    fontSize: pt(10),
    lineHeight: 1.25,
    paddingTop: pt(15),
    paddingLeft: pt(7),
    paddingRight: pt(7),
  },
  redesignedBox: {
    borderWidth: pt(0.8),
    borderColor: "#a0a0a0",
    borderRadius: pt(3),
    paddingTop: pt(4),
    paddingLeft: pt(7),
  },
  redesignedLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: pt(7.5),
    letterSpacing: pt(0.25),
    color: "#3f84b5",
  },
  // Attribute/Disziplinen: rechtsbündig neben der gedruckten Beschriftung.
  stat: {
    fontSize: pt(11),
    lineHeight: 1.25,
    textAlign: "right",
    paddingTop: pt(8),
    paddingRight: pt(10),
  },
  // Attribute und Disziplinen 2px höher als Schutz und Stress: ihre gedruckten
  // Kästen sind mit 25 Einheiten die niedrigsten des Bogens (.pf-static--attr).
  statAttr: {
    fontSize: pt(11),
    lineHeight: 1.25,
    textAlign: "right",
    paddingTop: pt(6),
    paddingRight: pt(10),
  },
  // Der maximale Stress steht in einem eigenen, schmalen Kasten ohne
  // gedruckte Beschriftung — dort ist mittig richtig (.pf-static--stress).
  stress: {
    fontSize: pt(11),
    lineHeight: 1.25,
    textAlign: "center",
    paddingTop: pt(8),
    paddingLeft: pt(7),
    paddingRight: pt(7),
  },
  listLine: {
    fontSize: pt(10),
    lineHeight: 1.35,
  },
  cheatPage: {
    fontFamily: "Helvetica",
    color: INK,
    // Innerhalb des Rahmens (siehe docFrame): 20 Einheiten Blattrand plus die
    // Innenabstände des Rahmens, genau wie .pf-doc/.pf-doc-frame am
    // Bildschirm (30 oben, 34 seitlich, 18 unten).
    paddingTop: pt(50),
    // Platz für die auf jeder Seite wiederholte Markenzeile am Blattfuß.
    paddingBottom: pt(56),
    paddingHorizontal: pt(54),
  },
  // Der STA-Rahmen von Blatt 2 und 3: abgerundete blaue Umrandung wie auf dem
  // gedruckten Bogen (.pf-doc-frame am Bildschirm). Als eigenes, absolut
  // gesetztes und `fixed` wiederholtes Element — ein umschließender View mit
  // Rahmen kann in @react-pdf nicht über Seiten hinweg fließen, der Rahmen
  // risse am Seitenumbruch ab.
  docFrame: {
    position: "absolute",
    top: pt(20),
    left: pt(20),
    right: pt(20),
    bottom: pt(20),
    borderWidth: pt(2),
    borderStyle: "solid",
    borderColor: SHEET_BLUE,
    borderRadius: pt(20),
  },
  // Kopfzeile wie auf dem Bogen: „STAR TREK ADVENTURES" links, der Titelreiter
  // rechts (wie „PERSONNEL FILE").
  cheatMast: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: pt(4),
  },
  cheatWordmark: {
    fontFamily: "Helvetica-BoldOblique",
    fontSize: pt(15),
    letterSpacing: pt(1),
    color: SHEET_BLUE,
  },
  // Der Titelreiter: weiße Versalien mit Sperrung auf dem Blau der Vorlage.
  cheatTab: {
    backgroundColor: SHEET_BLUE,
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: pt(13),
    letterSpacing: pt(3),
    paddingVertical: pt(5),
    paddingHorizontal: pt(14),
    borderRadius: pt(4),
  },
  cheatBannerRule: {
    height: pt(2),
    backgroundColor: SHEET_BLUE_DIM,
    marginTop: pt(2),
    marginBottom: pt(10),
  },
  cheatSubline: {
    fontSize: pt(9),
    color: SHEET_BLUE,
    marginBottom: pt(12),
  },
  // Markenzeile am Blattfuß — dieselbe wie auf dem gedruckten Bogen. Als
  // fixed-Element auf jeder Seite des Zusatzblatts wiederholt.
  cheatFooter: {
    position: "absolute",
    bottom: pt(24),
    left: pt(56),
    right: pt(56),
    textAlign: "center",
    fontSize: pt(6),
    lineHeight: 1.4,
    color: "#9a9aa2",
  },
  // Biografie-Blatt: Fließtext im selben Grau wie der Bogen, Überschriften im
  // Blau der Vorlage.
  bioHeading: {
    fontFamily: "Helvetica-Bold",
    fontSize: pt(11),
    letterSpacing: pt(1),
    color: SHEET_BLUE,
    marginTop: pt(10),
    marginBottom: pt(4),
  },
  bioParagraph: {
    fontSize: pt(10),
    lineHeight: 1.5,
    marginBottom: pt(7),
  },
  bioListItem: {
    fontSize: pt(10),
    lineHeight: 1.5,
    marginBottom: pt(3),
    marginLeft: pt(10),
  },
  bioQuote: {
    fontSize: pt(10),
    lineHeight: 1.5,
    marginBottom: pt(7),
    marginLeft: pt(10),
    paddingLeft: pt(8),
    borderLeftWidth: pt(2),
    borderLeftColor: SHEET_BLUE_DIM,
    borderLeftStyle: "solid",
    color: SHEET_BLUE,
  },
  // Ein Talent wie ein Kasten des Bogens: dünne blaue Umrandung mit runden
  // Ecken, die Beschriftung oben links in gesperrten Versalien.
  cheatItem: {
    marginBottom: pt(8),
    padding: pt(8),
    borderWidth: pt(1),
    borderColor: SHEET_BLUE_DIM,
    borderStyle: "solid",
    borderRadius: pt(6),
  },
  cheatName: {
    fontFamily: "Helvetica-Bold",
    fontSize: pt(9),
    letterSpacing: pt(1),
    color: SHEET_BLUE,
  },
  cheatMeta: {
    fontSize: pt(8),
    color: "#8a8a8a",
    marginTop: pt(1),
    marginBottom: pt(3),
  },
  cheatText: {
    fontSize: pt(9),
    lineHeight: 1.4,
  },
  // Abschnittsüberschrift des Spickzettels („TALENTE", „MOMENTUM AUSGEBEN",
  // …) — gesperrte Versalien über einer dünnen Linie, wie .pf-doc-heading in
  // der Bildschirm-Vorschau.
  cheatSection: {
    fontFamily: "Helvetica-Bold",
    fontSize: pt(10),
    letterSpacing: pt(2),
    color: SHEET_BLUE,
    marginTop: pt(14),
    marginBottom: pt(6),
    paddingBottom: pt(3),
    borderBottomWidth: pt(1),
    borderBottomColor: SHEET_BLUE_DIM,
    borderBottomStyle: "solid",
  },
  cheatIntro: {
    fontSize: pt(8.5),
    lineHeight: 1.4,
    color: "#6a6a6a",
    marginBottom: pt(6),
  },
  // Eine Regelzeile. Bewusst OHNE Kasten: fünfzehn davon als Kästen wären
  // eine Kästchenwand (auf dem Bildschirm ebenso, siehe .pf-doc-rule).
  cheatRule: {
    marginBottom: pt(5),
  },
  cheatRuleHead: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  cheatRuleTerm: {
    fontFamily: "Helvetica-Bold",
    fontSize: pt(8.5),
    letterSpacing: pt(0.8),
  },
  cheatRuleCost: {
    fontSize: pt(8),
    letterSpacing: pt(0.8),
    color: SHEET_BLUE,
    marginLeft: pt(5),
  },
  cheatRuleText: {
    fontSize: pt(8.5),
    lineHeight: 1.4,
    marginTop: pt(1),
  },
});

function experienceLabel(stats: CharacterStats): string {
  const option = EXPERIENCE_OPTIONS.find((o) => o.value === stats.experience);
  return option?.label ?? "";
}

// Ein Kasten mit Freitext (Kopfbereich des Bogens).
function Field({ box, value }: { box: Box; value: string | null }) {
  if (!value) return null;
  return (
    <View style={{ ...boxStyle(box), overflow: "hidden" }}>
      <Text style={styles.field}>{value}</Text>
    </View>
  );
}

// Ein Listenkasten: je Eintrag eine Zeile. Was nicht mehr in den Kasten passt,
// wird abgeschnitten — genau wie auf dem Papier.
function ListBox({ box, entries }: { box: Box; entries: string[] }) {
  if (entries.length === 0) return null;
  return (
    <View style={{ ...boxStyle(box), overflow: "hidden", paddingTop: pt(17), paddingHorizontal: pt(7) }}>
      {entries.map((entry, index) => (
        <Text key={`${entry}-${index}`} style={styles.listLine}>
          {entry}
        </Text>
      ))}
    </View>
  );
}

interface PersonnelFilePdfInput {
  name: string;
  rank: string | null;
  species: string | null;
  appearance?: CharacterAppearance;
  dateOfBirth?: string | null;
  ingameYear?: number | null;
  portrait: string | null;
  // Der auf dem Original gewählte Ausschnitt (siehe src/lib/portraitCrop.ts).
  portraitCrop?: PortraitCrop | null;
  stats: CharacterStats;
}

export interface CharacterSheetPdfInput extends PersonnelFilePdfInput {
  earnedAp: number;
  // Katalog für den Spickzettel — der Regeltext steht nicht am Charakter.
  talents: Talent[];
  // Aktuelle Technomage-Daten der Kampagne; ohne Moduldefinition greift der
  // eingebaute Fact-Book-Katalog.
  technomageSpells?: RuleModuleDefinition["spells"];
  technomageSchools?: RuleModuleDefinition["schools"];
  // Hausregeln der Runde (gepflegt unter /gm/rules); leer = kein Abschnitt.
  campaignRules: CampaignRule[];
  // Biografie als Markdown-Quelltext (characters.source_md). @react-pdf kennt
  // kein HTML, das gerenderte bio-Feld nützt hier also nichts — die einfachen
  // Blöcke daraus baut toPdfBlocks.
  bioMarkdown?: string | null;
}

// Das Portrait im Bildkasten oben links. Es füllt den Kasten (wie
// object-fit: cover am Bildschirm, zuzüglich des gewählten Ausschnitts) und
// ist oben links unter 45° angeschnitten,
// damit es die gedruckte Schräge des Kastens aufnimmt — dieselben Anteile wie
// .pf-photo (33 % der Breite, 30 % der Höhe). @react-pdf kennt kein clip-path;
// der Zuschnitt läuft deshalb über eine SVG-Maske.
// <Image> ist bei @react-pdf dieselbe Komponente für Seite und SVG, die Typen
// kennen aber nur die Seiten-Variante (kein x/y/preserveAspectRatio/clipPath).
const SvgImage = Image as unknown as React.ComponentType<{
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  clipPath?: string;
}>;

const PHOTO_BEVEL_X = PHOTO_BOX.width * 0.33;
const PHOTO_BEVEL_Y = PHOTO_BOX.height * 0.3;

function Portrait({
  src,
  crop,
}: {
  src: string;
  crop?: PortraitCrop | null;
}) {
  const { width: w, height: h } = PHOTO_BOX;
  // Derselbe Ausschnitt wie am Bildschirm, nur anders ausgedrückt: @react-pdf
  // kennt kein transform, aber overflow: hidden am <View> und objectFit/
  // objectPosition am <Image> (siehe pdfCropBox in src/lib/portraitCrop.ts).
  // Gespeichert ist das unbeschnittene Original.
  // Der äußere Kasten verwendet PDF-Punkte. Auch die innere Bildgröße und
  // die Zoom-Verschiebung müssen in derselben Einheit berechnet werden.
  const box = pdfCropBox(crop ?? DEFAULT_CROP, { width: pt(w), height: pt(h) });
  return (
    <>
      <View style={{ ...boxStyle(PHOTO_BOX), overflow: "hidden" }}>
        {/* Das Bild füllt den (ggf. vergrößerten) Kasten. objectFit gibt es nur
            an der Seiten-Variante von <Image> — die SVG-Variante ignoriert
            preserveAspectRatio und würde das Bild verzerren. */}
        <Image
          style={{
            position: "absolute",
            left: box.left,
            top: box.top,
            width: box.width,
            height: box.height,
            objectFit: "cover",
            objectPositionX: box.objectPositionX,
            objectPositionY: box.objectPositionY,
          }}
          src={src}
        />
      </View>
      {/* Die Schräge oben links: statt das Bild zu beschneiden (clip-path kennt
          @react-pdf nicht), wird die Ecke des Bogens noch einmal ÜBER das Bild
          gelegt — dieselbe Grafik, auf das Dreieck beschnitten. So bleibt die
          gedruckte Schräglinie sichtbar, genau wie am Bildschirm. */}
      <Svg style={boxStyle(PHOTO_BOX)} viewBox={`0 0 ${w} ${h}`}>
        <Defs>
          <ClipPath id="pf-photo-bevel">
            <Polygon points={`0,0 ${PHOTO_BEVEL_X},0 0,${PHOTO_BEVEL_Y}`} />
          </ClipPath>
        </Defs>
        <SvgImage
          src={PERSONNEL_FILE_ART_PNG}
          x={-PHOTO_BOX.left}
          y={-PHOTO_BOX.top}
          width={816}
          height={1056}
          clipPath="url(#pf-photo-bevel)"
        />
      </Svg>
    </>
  );
}

// Ein Kästchen der Reihen „Entschlossenheit" und „Stress" — dieselbe Optik wie
// .pf-check am Bildschirm: weißer Kasten mit dünnem Rand in der Akzentfarbe,
// gefüllt wenn gesetzt, blass wenn der Charakter das Kästchen nicht nutzt.
function CheckBox({
  point,
  size,
  filled,
  dim = false,
}: {
  point: Point;
  size: number;
  filled: boolean;
  dim?: boolean;
}) {
  const color = dim ? SHEET_BLUE_FADED : SHEET_BLUE;
  return (
    <View
      style={{
        position: "absolute",
        left: pt(point.left),
        top: pt(point.top),
        width: pt(size),
        height: pt(size),
        borderWidth: pt(1),
        borderStyle: "solid",
        borderColor: color,
        borderRadius: pt(3),
        backgroundColor: filled ? color : "#ffffff",
      }}
    />
  );
}

function SheetPage({ input }: { input: PersonnelFilePdfInput }) {
  const { stats } = input;
  const attributes = stats.attributes as unknown as Record<string, number | null>;
  const departments = stats.departments as unknown as Record<string, number | null>;
  const maxStress = computeStress(stats);
  const appearanceValues = new Map(characterAppearanceLines(input.appearance).map(({ label, value }) => [label, value]));
  const birthDate = formatDateOfBirth(
    input.dateOfBirth,
    inferAgeFromDateOfBirth(input.dateOfBirth, input.ingameYear),
  );

  return (
    <Page size={[PAGE_WIDTH, PAGE_HEIGHT]} style={styles.page}>
      <Image style={styles.art} src={PERSONNEL_FILE_ART_PNG} />

      {/* Das Portrait im Bildkasten oben links. Fehlt es oder ist es nicht
          abrufbar, bleibt der Kasten leer — ein fehlgeschlagener Bild-Download
          darf den Export nicht scheitern lassen (siehe renderSheetDocument). */}
      {input.portrait && (
        <Portrait src={input.portrait} crop={input.portraitCrop} />
      )}

      <View style={{ ...boxStyle(HEAD_REDESIGN_BACKGROUND), backgroundColor: "white" }} />
      {HEAD_REDESIGN_FIELDS.map(({ key, label }) => (
        <View key={key} style={{ ...boxStyle(HEAD_BOXES[key]), ...styles.redesignedBox }}>
          <Text style={styles.redesignedLabel}>{label}</Text>
        </View>
      ))}

      <Field box={HEAD_BOXES.name} value={input.name} />
      <Field box={HEAD_BOXES.pronouns} value={stats.pronouns} />
      <Field box={HEAD_BOXES.rank} value={input.rank} />
      <Field box={HEAD_BOXES.assignment} value={stats.assignment} />
      <Field box={HEAD_BOXES.characterRole} value={getRoleLabel(stats.characterRole)} />
      <Field
        box={HEAD_BOXES.reputation}
        value={stats.reputation === null ? null : String(stats.reputation)}
      />
      <Field
        box={HEAD_BOXES.traits}
        value={[getSpeciesListLabel(input.species), stats.traits].filter(Boolean).join(" · ") || null}
      />
      <Field box={HEAD_BOXES.environment} value={stats.environment} />
      <Field box={HEAD_BOXES.upbringing} value={stats.upbringing} />
      <Field box={HEAD_BOXES.careerPath} value={stats.careerPath} />
      <Field box={HEAD_BOXES.experience} value={experienceLabel(stats) || null} />
      <Field box={HEAD_BOXES.careerEvent1} value={stats.careerEvents[0] ? careerEventTitle(stats.careerEvents[0]) : null} />
      <Field box={HEAD_BOXES.careerEvent2} value={stats.careerEvents[1] ? careerEventTitle(stats.careerEvents[1]) : null} />
      <Field box={HEAD_BOXES.height} value={appearanceValues.get("Größe") ?? null} />
      <Field box={HEAD_BOXES.weight} value={appearanceValues.get("Gewicht") ?? null} />
      <Field box={HEAD_BOXES.hairColor} value={appearanceValues.get("Haarfarbe") ?? null} />
      <Field box={HEAD_BOXES.eyeColor} value={appearanceValues.get("Augenfarbe") ?? null} />
      <Field box={HEAD_BOXES.skinColor} value={appearanceValues.get("Hautfarbe") ?? null} />
      <Field box={HEAD_BOXES.dateOfBirth} value={birthDate} />

      {ATTRIBUTE_FIELDS.map((field) => {
        const value = attributes[field.key];
        if (value === null || value === undefined) return null;
        return (
          <View key={field.key} style={boxStyle(ATTRIBUTE_BOXES[field.key])}>
            <Text style={styles.statAttr}>{value}</Text>
          </View>
        );
      })}
      {DEPARTMENT_FIELDS.map((field) => {
        const value = departments[field.key];
        if (value === null || value === undefined) return null;
        return (
          <View key={field.key} style={boxStyle(DEPARTMENT_BOXES[field.key])}>
            <Text style={styles.statAttr}>{value}</Text>
          </View>
        );
      })}

      {stats.resistance !== null && (
        <View style={boxStyle(RESISTANCE_BOX)}>
          <Text style={styles.stat}>{stats.resistance}</Text>
        </View>
      )}
      {maxStress !== null && (
        <View style={boxStyle(STRESS_VALUE_BOX)}>
          <Text style={styles.stress}>{maxStress}</Text>
        </View>
      )}

      {/* Entschlossenheit: gefüllte Kästchen, so viele wie der Charakter hat.
          Die Stress-Reihe bleibt leer — sie wird am Spieltisch abgestrichen;
          Kästchen jenseits des Maximums stehen blass da (wie .pf-check--out). */}
      {DETERMINATION_POINTS.map((point, index) => (
        <CheckBox
          key={index}
          point={point}
          size={18}
          filled={index < (stats.determination ?? 0)}
        />
      ))}
      {STRESS_POINTS.map((point, index) => (
        <CheckBox
          key={index}
          point={point}
          size={20}
          filled={false}
          dim={maxStress === null || index >= maxStress}
        />
      ))}

      <ListBox box={LIST_BOXES.values} entries={stats.values} />
      <ListBox box={LIST_BOXES.focuses} entries={stats.focuses} />
      <ListBox box={LIST_BOXES.pastimes} entries={stats.pastimes} />
      <ListBox box={LIST_BOXES.attacks} entries={stats.attacks} />
      <ListBox box={LIST_BOXES.speciesAbilities} entries={stats.speciesAbilities} />
      <ListBox
        box={LIST_BOXES.talents}
        entries={stats.talents.map((entry) => parseTalentEntry(entry).name)}
      />
      <ListBox box={LIST_BOXES.specialRules} entries={getRoleBonusEntries(stats.characterRole, stats.specialRules)} />
      <ListBox box={LIST_BOXES.equipment} entries={stats.equipment} />
    </Page>
  );
}

// Spickzettel im Look des Bogens: blaues Banner, blaue Namen, Regeltext in
// Grau. Läuft der Text über die Seite, bricht @react-pdf automatisch um.
function CheatSheetPage({ input }: { input: CharacterSheetPdfInput }) {
  const byName = new Map(
    input.talents.map((talent) => [talent.name.toLowerCase(), talent]),
  );
  const learnedSpells = input.stats.technomage.spells
    .map((spellId) => getTechnomageSpell(spellId, input.technomageSpells))
    .filter((spell): spell is NonNullable<typeof spell> => Boolean(spell));
  const technomageLevel = technomageLevelFromAp(input.earnedAp);
  const knownSpellCount = new Set(input.stats.technomage.spells).size;
  const knownSpellLimit = technomageKnownSpellLimit(
    technomageLevel,
    input.stats.attributes.reason,
  );
  const powerPointMaximum = technomagePowerPointMaximum(
    technomageLevel,
    input.stats.attributes.fitness,
    input.stats.attributes.presence,
  );
  const currentPowerPoints = effectiveTechnomagePowerPoints(
    input.stats.technomage.powerPointsCurrent,
    input.stats.technomage.powerPointsMaximumAtLastUpdate,
    powerPointMaximum,
  );

  return (
    <Page size={[PAGE_WIDTH, PAGE_HEIGHT]} style={styles.cheatPage}>
      <View style={styles.docFrame} fixed />
      <View style={styles.cheatMast}>
        <Text style={styles.cheatWordmark}>STAR TREK ADVENTURES</Text>
        <Text style={styles.cheatTab}>CHEAT SHEET</Text>
      </View>
      <View style={styles.cheatBannerRule} />
      <Text style={styles.cheatSubline}>
        {input.name}
        {input.rank ? ` · ${input.rank}` : ""} — Spickzettel
      </Text>
      <Text style={styles.cheatFooter} fixed>
        {SHEET_FOOTER}
      </Text>

      <Text style={styles.cheatSection}>TALENTE · TALENTS</Text>

      {input.stats.talents.map((entry, index) => {
        const { name, original } = parseTalentEntry(entry);
        const talent = byName.get(original.toLowerCase());
        return (
          <View key={`${entry}-${index}`} style={styles.cheatItem} wrap={false}>
            <Text style={styles.cheatName}>{name.toUpperCase()}</Text>
            {talent && (
              <Text style={styles.cheatMeta}>
                {talentCategoryLabel(talent.category)}
                {talent.requirement ? ` · ${talent.requirement}` : ""}
              </Text>
            )}
            {talent ? (
              // Markdown wie bei den Hausregeln über toPdfBlocks zerlegt.
              toPdfBlocks(talent.description).map((block, i) => (
                <Text key={i} style={styles.cheatText}>
                  {block.kind === "listItem" && "• "}
                  <Spans spans={block.spans} />
                </Text>
              ))
            ) : (
              <Text style={styles.cheatText}>
                Nicht im Katalog — kein Regeltext hinterlegt.
              </Text>
            )}
          </View>
        );
      })}
      {isTechnomageRole(input.stats.characterRole) && (
        <>
          <Text style={styles.cheatSection}>SPELLS · TECHNO-MAGIE</Text>
          <Text style={styles.cheatIntro}>
            Techno-Mage-Stufe {technomageLevel} · Bekannte Spells: {knownSpellCount} /{" "}
            {knownSpellLimit} · Power Points: {currentPowerPoints} / {powerPointMaximum}
          </Text>
          {learnedSpells.map((spell) => {
            const details = technomageSpellDetails(
              spell,
              input.stats.technomage.primarySchool,
              input.stats.technomage.weakSchools,
            );
            return (
              <View key={spell.id} style={styles.cheatItem}>
                <Text style={styles.cheatName}>{spell.name.toUpperCase()}</Text>
                <Text style={styles.cheatMeta}>
                  {getTechnomageSchool(spell.school, input.technomageSchools)?.label ?? spell.school} · Fact Book S.{" "}
                  {spell.sourcePage}
                </Text>
                {details.fields.map(({ label, value }) => (
                  <Text key={label} style={styles.cheatText}>
                    {label}: {value}
                  </Text>
                ))}
                <Text style={styles.cheatText}>
                  Spell-Beschreibung: {details.mechanics}
                </Text>
                <Text style={styles.cheatText}>Fluff: {details.fluff}</Text>
              </View>
            );
          })}
        </>
      )}
    </Page>
  );
}

// Blatt 3: die Regeln. Eigenes Blatt statt hinter den Talenten, weil sie an
// keinem Charakter hängen — wer sie am Tisch braucht, druckt genau dieses
// eine Blatt.
function RulesPage({ input }: { input: CharacterSheetPdfInput }) {
  return (
    <Page size={[PAGE_WIDTH, PAGE_HEIGHT]} style={styles.cheatPage}>
      <View style={styles.docFrame} fixed />
      <View style={styles.cheatMast}>
        <Text style={styles.cheatWordmark}>STAR TREK ADVENTURES</Text>
        <Text style={styles.cheatTab}>RULES</Text>
      </View>
      <View style={styles.cheatBannerRule} />
      <Text style={styles.cheatSubline}>
        {input.name}
        {input.rank ? ` · ${input.rank}` : ""} — Regeln
      </Text>
      <Text style={styles.cheatFooter} fixed>
        {SHEET_FOOTER}
      </Text>

      {/* Momentum, Bedrohung und Entschlossenheit — dieselbe Liste wie in der
          Bildschirm-Vorschau (siehe coreRules.ts). */}
      {CORE_RULES.map((section) => (
        <View key={section.title}>
          <Text style={styles.cheatSection}>
            {`${section.title.toUpperCase()} · ${section.original.toUpperCase()}`}
          </Text>
          {section.intro && (
            <Text style={styles.cheatIntro}>{section.intro}</Text>
          )}
          {section.items.map((item) => (
            <View key={item.term} style={styles.cheatRule} wrap={false}>
              <View style={styles.cheatRuleHead}>
                <Text style={styles.cheatRuleTerm}>
                  {item.term.toUpperCase()}
                </Text>
                {item.cost && (
                  <Text style={styles.cheatRuleCost}>{item.cost}</Text>
                )}
              </View>
              <Text style={styles.cheatRuleText}>{item.text}</Text>
            </View>
          ))}
        </View>
      ))}

      {/* Hausregeln der Runde hinter den Regeln aus dem Regelwerk; gibt es
          keine, fällt der Abschnitt weg. */}
      {input.campaignRules.length > 0 && (
        <View>
          <Text style={styles.cheatSection}>EIGENE REGELN · HOUSE RULES</Text>
          {input.campaignRules.map((rule) => (
            <View key={rule.id} style={styles.cheatRule} wrap={false}>
              <View style={styles.cheatRuleHead}>
                <Text style={styles.cheatRuleTerm}>
                  {rule.name.toUpperCase()}
                </Text>
              </View>
              {/* Markdown: @react-pdf kennt kein HTML, deshalb wie bei der
                  Biografie über toPdfBlocks in einfache Blöcke zerlegt. */}
              {toPdfBlocks(rule.body).map((block, i) => (
                <Text key={i} style={styles.cheatRuleText}>
                  {block.kind === "listItem" && "• "}
                  <Spans spans={block.spans} />
                </Text>
              ))}
            </View>
          ))}
        </View>
      )}
    </Page>
  );
}

// Letztes Blatt: die Biografie im Look der übrigen. Fehlt sie, fällt das
// Blatt ohne Biografie weglassen, damit kein leeres Blatt gedruckt wird.
function BiographyPage({ input }: { input: CharacterSheetPdfInput }) {
  const blocks = toPdfBlocks(input.bioMarkdown ?? "");
  if (blocks.length === 0) return null;

  return (
    <Page size={[PAGE_WIDTH, PAGE_HEIGHT]} style={styles.cheatPage}>
      <View style={styles.docFrame} fixed />
      <View style={styles.cheatMast}>
        <Text style={styles.cheatWordmark}>STAR TREK ADVENTURES</Text>
        <Text style={styles.cheatTab}>BIOGRAPHY</Text>
      </View>
      <View style={styles.cheatBannerRule} />
      <Text style={styles.cheatSubline}>
        {input.name}
        {input.rank ? ` · ${input.rank}` : ""} — Biografie
      </Text>
      <Text style={styles.cheatFooter} fixed>
        {SHEET_FOOTER}
      </Text>

      {blocks.map((block, index) => {
        if (block.kind === "heading") {
          // Überschriften stehen in Versalien — dort trägt eine zusätzliche
          // Fett-Auszeichnung nichts bei, der reine Text genügt.
          return (
            <Text key={index} style={styles.bioHeading}>
              {block.text.toUpperCase()}
            </Text>
          );
        }
        if (block.kind === "listItem") {
          return (
            <Text key={index} style={styles.bioListItem}>
              • <Spans spans={block.spans} />
            </Text>
          );
        }
        if (block.kind === "quote") {
          return (
            <Text key={index} style={styles.bioQuote}>
              <Spans spans={block.spans} />
            </Text>
          );
        }
        return (
          <Text key={index} style={styles.bioParagraph}>
            <Spans spans={block.spans} />
          </Text>
        );
      })}
    </Page>
  );
}

async function renderSheetDocument(
  input: PersonnelFilePdfInput,
  supplements?: ReactNode,
): Promise<Buffer> {
  const title = `Charakterbogen ${input.name}`;
  function render(portrait: string | null) {
    return renderToBuffer(
      <Document title={title} author="Neo-Archiv" creator="Neo-Archiv">
        <SheetPage input={{ ...input, portrait }} />
        {supplements}
      </Document>,
    );
  }

  try {
    return await render(input.portrait);
  } catch (err) {
    // Ein nicht abrufbares Portrait soll den Export nicht verhindern.
    if (!input.portrait) throw err;
    return render(null);
  }
}

export function renderPersonnelFilePdf(
  input: PersonnelFilePdfInput,
): Promise<Buffer> {
  return renderSheetDocument(input);
}

export function renderCharacterSheetPdf(
  input: CharacterSheetPdfInput,
): Promise<Buffer> {
  return renderSheetDocument(input, (
    <>
      {(input.stats.talents.length > 0 ||
        isTechnomageRole(input.stats.characterRole)) && (
        <CheatSheetPage input={input} />
      )}
      <RulesPage input={input} />
      <BiographyPage input={input} />
    </>
  ));
}
