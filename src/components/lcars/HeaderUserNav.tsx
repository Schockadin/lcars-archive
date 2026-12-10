"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { logout } from "@/app/login/actions";
import { clearServiceWorkerPageCache } from "@/lib/swCache";
import { clearAllInputDrafts } from "@/lib/inputDraft";
import { DB_PERMISSIONS } from "@/lib/permissions";
import {
  ProfileNavIcon,
  AdminNavIcon,
  GmNavIcon,
  LogoutNavIcon,
  HelpIcon,
  BookIcon,
} from "@/lib/icons";
import { useAnchoredDropdown } from "./useAnchoredDropdown";

interface NavMenuItem {
  href: string;
  label: string;
  // Überschrift, unter der der Eintrag im Dropdown einsortiert wird. Elf
  // Admin- bzw. neun Leitungs-Einträge in einer flachen Liste sind nicht mehr
  // überblickbar.
  group?: string;
  // Recht(e), die den Eintrag freischalten (granulares RBAC, siehe
  // permissions.ts). Ein Array = „mindestens eines davon genügt". Fehlt das
  // Feld, ist der Eintrag für jede angemeldete Person da (Profil-Menü).
  permission?: string | readonly string[];
}

// ZWEI getrennte Staff-Dropdowns statt eines gemischten: „Leitung" führt die
// Werkzeuge der Spielleitung (/gm), „Admin" die der Verwaltung (/admin). Wer
// beide Rollen hat, sieht beide Menüs nebeneinander — die Aufgaben bleiben
// damit auch dann sauber getrennt. Innerhalb eines Menüs werden die Einträge
// weiterhin NACH RECHTEN gefiltert (nicht nach Rolle).
// Gegliedert wie das Admin-Menü, nach Aufgabe statt nach Reihenfolge des
// Entstehens: was die Runde als Ganzes betrifft, was an den Figuren hängt,
// was aus dem Regelwerk kommt, was am Archiv gepflegt wird.
const GM_ITEMS: NavMenuItem[] = [
  {
    href: "/gm/missions",
    label: "Missionen",
    permission: "gm.access",
    group: "Kampagne",
  },
  {
    href: "/gm/sessions",
    label: "Sessions",
    permission: "gm.access",
    group: "Kampagne",
  },
  // Verwaltung der Figuren: wem sie gehören und wo ihre Erschaffung steht.
  {
    href: "/gm/characters",
    label: "Charaktere",
    permission: "gm.access",
    group: "Charaktere",
  },
  // Das Blatt für den Tisch: alle Werte nebeneinander, wenn eine Probe
  // angesagt wird — zusammen mit den AP-Konten das, was an den Figuren hängt.
  {
    href: "/gm/gruppe",
    label: "Gruppenblatt",
    permission: "gm.access",
    group: "Charaktere",
  },
  { href: "/gm/ap", label: "AP", permission: "gm.access", group: "Charaktere" },
  {
    href: "/gm/talents",
    label: "Talente",
    permission: "gm.access",
    group: "Regelwerk",
  },
  {
    href: "/gm/focuses",
    label: "Schwerpunkte",
    permission: "gm.access",
    group: "Regelwerk",
  },
  {
    href: "/gm/campaign",
    label: "Kampagne",
    permission: "gm.access",
    group: "Regelwerk",
  },
  {
    href: "/gm/chronologie",
    label: "Chronologie",
    permission: "gm.access",
    group: "Inhalte",
  },
  {
    href: "/gm/dialogues",
    label: "Gespräche",
    permission: "gm.access",
    group: "Inhalte",
  },
];

const ADMIN_ITEMS: NavMenuItem[] = [
  {
    href: "/admin/users",
    label: "User",
    permission: "users.manage",
    group: "Konten",
  },
  {
    href: "/admin/permissions",
    label: "Rollen",
    permission: "users.manage",
    group: "Konten",
  },
  {
    href: "/admin/content",
    label: "Inhalte",
    permission: "content.moderate",
    group: "Inhalte",
  },
  {
    href: "/admin/content/trash",
    label: "Papierkorb",
    permission: "content.moderate",
    group: "Inhalte",
  },
  {
    href: "/admin/content/images",
    label: "Bilder",
    permission: "content.moderate",
    group: "Inhalte",
  },
  {
    href: "/admin/changelog",
    label: "Changelog",
    permission: "admin.access",
    group: "Inhalte",
  },
  {
    href: "/admin/db",
    label: "DB",
    permission: DB_PERMISSIONS,
    group: "System",
  },
  {
    href: "/admin/scripts",
    label: "Scripts",
    permission: "admin.access",
    group: "System",
  },
  {
    href: "/admin/rag",
    label: "RAG",
    permission: "admin.access",
    group: "System",
  },
  {
    href: "/admin/import",
    label: "Import",
    permission: "admin.access",
    group: "System",
  },
  {
    href: "/admin/stats",
    label: "Statistiken",
    permission: "admin.access",
    group: "Protokolle",
  },
  {
    href: "/admin/audit-log",
    label: "Audit-Log",
    permission: "admin.access",
    group: "Protokolle",
  },
  {
    href: "/admin/error-log",
    label: "Fehler-Log",
    permission: "admin.access",
    group: "Protokolle",
  },
];

// Bündelt die (bereits nach Rechten gefilterten) Einträge in der Reihenfolge
// ihres ersten Auftretens zu Gruppen. Einträge ohne Gruppe landen in einem
// Block ohne Überschrift — so bleibt das Leitungs-Menü unverändert flach.
function groupItems(
  items: NavMenuItem[],
): { group?: string; entries: NavMenuItem[] }[] {
  const out: { group?: string; entries: NavMenuItem[] }[] = [];
  for (const item of items) {
    const last = out[out.length - 1];
    if (last && last.group === item.group) last.entries.push(item);
    else out.push({ group: item.group, entries: [item] });
  }
  return out;
}

function visibleItems(
  items: NavMenuItem[],
  permissions: string[],
): NavMenuItem[] {
  return items.filter((item) => {
    if (!item.permission) return true;
    return Array.isArray(item.permission)
      ? item.permission.some((p) => permissions.includes(p))
      : permissions.includes(item.permission as string);
  });
}

// Kleines Icon vor dem Label — meist im Header/Desktop per CSS ausgeblendet,
// im minimalistischen UI auf Mobile sichtbar. Die Hilfe bleibt immer sichtbar
// (siehe minimal-ui.css). aria-hidden, da das Label die Bedeutung trägt.
function NavPillContent({
  icon,
  label,
  iconAlwaysVisible = false,
}: {
  icon: ReactNode;
  label: string;
  iconAlwaysVisible?: boolean;
}) {
  return (
    <>
      <span
        className={`lcars-usernav-icon${iconAlwaysVisible ? " lcars-usernav-icon--always" : ""}`}
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="lcars-usernav-label">{label}</span>
    </>
  );
}

// Ein Dropdown-Pill mit seinen Einträgen. Eigene Komponente, weil es davon
// jetzt drei gibt (Profil/Leitung/Admin) und jedes seinen eigenen
// Öffnungs-Zustand und seine eigene Verankerung braucht.
function NavDropdown({
  label,
  icon,
  items,
  active,
  placement,
  slotClassName,
}: {
  label: string;
  icon: ReactNode;
  items: NavMenuItem[];
  // true = der aktuelle Pfad liegt im Bereich dieses Menüs.
  active: boolean;
  placement: "bottom" | "right" | "right-bottom";
  slotClassName: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Navigation (auch per Browser-Zurück) schließt ein offen gebliebenes
  // Dropdown — State-Anpassung während des Renders statt in einem Effect
  // (siehe React-Doku "Adjusting state when a prop changes"), sonst würde
  // ein setState direkt im Effect-Body einen unnötigen Zusatz-Render
  // auslösen.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  const anchor = useAnchoredDropdown({
    isOpen: open,
    triggerRef,
    panelRef,
    onClose: () => setOpen(false),
    placement,
  });

  return (
    <>
      {/* Das Pill selbst verlinkt bewusst nirgends hin, nur die Einträge im
          Dropdown tun das. */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        className={`${active ? "lcars-usernav-pill lcars-menu-active" : "lcars-usernav-pill"} ${slotClassName}`}
      >
        <NavPillContent icon={icon} label={label} />
      </button>

      {open &&
        anchor &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            aria-label={label}
            className="lcars-search-dropdown"
            style={{
              // Je nach placement ist top ODER bottom gesetzt; der jeweils
              // andere Wert ist undefined und wird von React ausgelassen.
              top: anchor.top,
              bottom: anchor.bottom,
              left: anchor.left,
              minWidth: anchor.width,
              maxHeight: anchor.maxHeight,
            }}
          >
            {groupItems(items).map(({ group, entries }) => (
              <div key={group ?? "_"} role="group" aria-label={group}>
                {group && (
                  <div className="lcars-search-group-label">{group}</div>
                )}
                {entries.map((item) => {
                  // Unterseiten färben ihren Eintrag mit ein (z.B.
                  // /user/characters/12/stats → „Meine Charaktere"). Ausgenommen
                  // ist „Einstellungen" (/user), dessen Pfad Präfix ALLER
                  // User-Seiten ist — dort bleibt es beim exakten Vergleich.
                  const active =
                    pathname === item.href ||
                    (item.href !== "/user" &&
                      pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setOpen(false)}
                      className={
                        active
                          ? "lcars-search-item lcars-menu-active"
                          : "lcars-search-item"
                      }
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

export default function HeaderUserNav({
  permissions,
  hasCharacters = false,
  columns = 3,
  variant = "header",
}: {
  permissions: string[];
  // Ob mit dem Konto mindestens ein Charakter verknüpft ist. Entscheidet
  // allein darüber, ob „Meine Charaktere" auch OHNE das Recht „Inhalte anlegen"
  // erscheint (z.B. eine Leserolle, der die Spielleitung eine Akte zugewiesen
  // hat) — wer anlegen darf, sieht den Punkt ohnehin, siehe unten.
  hasCharacters?: boolean;
  columns?: number;
  // "header": horizontales Pill-Grid im Header (LCARS). "sidebar": vertikale
  // Liste in der Sidebar (minimalistisches UI) — die Dropdowns klappen dann
  // nach rechts auf, an der Unterkante des Pills verankert (siehe placement).
  variant?: "header" | "sidebar";
}) {
  const pathname = usePathname();

  // „Suche" ist bewusst NICHT mehr hier: die Suche hat einen eigenen Eintrag
  // (Lupe) im Hauptmenü (MAIN_NAV/SidebarMenu.tsx), der Header-Button wäre
  // doppelt.
  //
  // Charaktere, Inhalte und Einstellungen stehen seit v1.29.48 unter EINEM
  // Pill „Profil" mit Dropdown — gebaut wie Leitung/Admin. Vorher lagen sie
  // als drei einzelne Pills daneben; zusammen mit den beiden Staff-Menüs und
  // dem Logout sprengte das die Zeile, und drei der sechs Pills führten in
  // denselben Bereich (/user).
  //
  // „Meine Charaktere" (/user/characters) sieht, wer dort etwas zu tun hat: eine
  // verknüpfte Akte ODER das Recht, eine anzulegen. Der zweite Fall war eine
  // Sackgasse — der Punkt hing allein an hasCharacters, und seit „Neuer
  // Charakter" aus „Meine Inhalte" ausgezogen ist, führte für eine
  // Spieler-Rolle ohne Akte KEIN Menüweg mehr zum Anlegen ihrer ersten.
  // Geprüft wird das Recht, nicht die Primärrolle (wie überall sonst): so
  // zählt es auch aus einer Zusatzrolle oder einem Rechte-Override.
  // Serverseitig maßgeblich bleibt createCharacterWizardAction, das dasselbe
  // Recht frisch aus der DB prüft.
  const mayCreateCharacter = permissions.includes("content.create");
  const profileItems: NavMenuItem[] = [
    ...(hasCharacters || mayCreateCharacter
      ? [{ href: "/user/characters", label: "Meine Charaktere" }]
      : []),
    { href: "/user/content", label: "Meine Inhalte" },
    { href: "/user/files", label: "Meine Dateien" },
    { href: "/user/notes", label: "Meine Notizen" },
    { href: "/user", label: "Einstellungen" },
  ];
  const campaignItems = visibleItems([
    { href: "/user/campaign/characters", label: "Charaktere", permission: "users.browse" },
    { href: "/user/rules", label: "Steigerungsregeln", permission: "users.browse" },
    { href: "/user/rules/focuses", label: "Schwerpunkte", permission: "users.browse" },
    { href: "/user/rules/talents", label: "Talente", permission: "users.browse" },
  ], permissions);

  const isCampaignRoute =
    pathname === "/user/rules" ||
    pathname.startsWith("/user/rules/") ||
    pathname.startsWith("/user/campaign/");

  const gmItems = visibleItems(GM_ITEMS, permissions);
  const adminItems = visibleItems(ADMIN_ITEMS, permissions);
  // In der Sidebar (minimalistisches UI) sitzen Leitung/Admin weit unten —
  // das Flyout wird deshalb an der UNTERkante des Pills verankert und wächst
  // nach oben, statt am oberen Rand zu kleben und unten aus dem Bild zu laufen.
  const placement = variant === "sidebar" ? "right-bottom" : "bottom";

  return (
    <nav
      className={`lcars-usernav lcars-usernav--${variant}`}
      style={{ "--usernav-cols": columns } as React.CSSProperties}
    >
      <NavDropdown
        label="Profil"
        icon={<ProfileNavIcon />}
        items={profileItems}
        active={pathname === "/user" || (pathname.startsWith("/user/") && !isCampaignRoute)}
        placement={placement}
        slotClassName="lcars-usernav-slot--profile"
      />

      {campaignItems.length > 0 && (
        <NavDropdown
          label="Kampagne"
          icon={<BookIcon />}
          items={campaignItems}
          active={isCampaignRoute}
          placement={placement}
          slotClassName="lcars-usernav-slot--rules"
        />
      )}

      {gmItems.length > 0 && (
        <NavDropdown
          label="Leitung"
          icon={<GmNavIcon />}
          items={gmItems}
          active={pathname.startsWith("/gm")}
          placement={placement}
          slotClassName="lcars-usernav-slot--gm"
        />
      )}

      {adminItems.length > 0 && (
        <NavDropdown
          label="Admin"
          icon={<AdminNavIcon />}
          items={adminItems}
          active={pathname.startsWith("/admin")}
          placement={placement}
          slotClassName="lcars-usernav-slot--admin"
        />
      )}

      {/* Die Anleitung sitzt seit v1.39 im Menü statt im Footer — und nur
          hier, also nur für Angemeldete. Wer ohne Konto liest, bekommt seine
          Erklärung stattdessen auf der Seite selbst: jede öffentliche Seite
          hat oben rechts denselben Fragezeichen-Knopf (siehe
          components/help/). Ein Link und kein Dropdown: Es gibt nichts
          auszuwählen.

          Als einziger Menüpunkt zeigt er sein Icon IMMER (sonst sind die
          Icons nur im minimalistischen UI auf Mobile zu sehen, siehe
          minimal-ui.css) — das Fragezeichen IST hier die Beschriftung, in
          jeder Oberfläche dasselbe Zeichen wie auf den Seiten. Im
          Header-Raster rutscht er per CSS neben den Logout in die untere
          Reihe. Die erste Reihe enthält Profil, Kampagne und Leitung (siehe
          header.css). */}
      <Link
        href="/tutorial"
        // aria-label, weil die Beschriftung im minimalistischen UI auf Mobile
        // ausgeblendet wird (siehe minimal-ui.css) — ein Link, von dem dann
        // nur ein aria-hidden-Icon übrig bliebe, hätte für Screenreader gar
        // keinen Namen mehr.
        aria-label="Hilfe"
        className={
          pathname === "/tutorial"
            ? "lcars-usernav-pill lcars-usernav-pill--help lcars-usernav-slot--help lcars-menu-active"
            : "lcars-usernav-pill lcars-usernav-pill--help lcars-usernav-slot--help"
        }
      >
        <NavPillContent icon={<HelpIcon />} label="Hilfe" iconAlwaysVisible />
      </Link>

      <form
        action={logout}
        className="lcars-usernav-form lcars-usernav-slot--logout"
        // Vor dem Abmelden den Offline-Seiten-Cache des Service Workers leeren,
        // damit personalisierte Seiten nach dem Logout nicht offline abrufbar
        // bleiben (siehe public/sw.js) — und aus demselben Grund die
        // gesicherten Formular-Eingaben dieser Sitzung (src/lib/inputDraft.ts).
        onSubmit={() => {
          clearServiceWorkerPageCache();
          clearAllInputDrafts();
        }}
      >
        <button type="submit" className="lcars-usernav-pill bg-lcars-quinary">
          <NavPillContent icon={<LogoutNavIcon />} label="Logout" />
        </button>
      </form>
    </nav>
  );
}
