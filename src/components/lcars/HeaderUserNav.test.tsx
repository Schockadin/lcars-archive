import { afterEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import HeaderUserNav from "./HeaderUserNav";
import { renderToStaticMarkup } from "react-dom/server";
import { BookIcon } from "@/lib/icons";

// usePathname/logout/Service-Worker-Cache brauchen einen Next-Runtime bzw. eine
// Server-Action — hier stellvertretend gemockt, geprüft wird allein, welche
// Menüs die Rechte eines Users freischalten.
const pathname = vi.hoisted(() => ({ current: "/user" }));
vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
}));
vi.mock("@/app/login/actions", () => ({ logout: vi.fn() }));
vi.mock("@/lib/swCache", () => ({ clearServiceWorkerPageCache: vi.fn() }));

afterEach(() => {
  pathname.current = "/user";
});

function menuButtons(): string[] {
  return screen
    .getAllByRole("button")
    .map((button) => button.textContent ?? "")
    .filter((label) => label === "Kampagne" || label === "Leitung" || label === "Admin");
}

function menuEintraege(): string[] {
  return screen.getAllByRole("menuitem").map((item) => item.textContent ?? "");
}

describe("HeaderUserNav: getrennte Staff-Menüs", () => {
  it("zeigt einem GM das Leitungs-Menü und mit Leserecht das Kampagnenmenü", () => {
    render(<HeaderUserNav permissions={["gm.access", "users.browse"]} />);
    expect(menuButtons()).toEqual(["Kampagne", "Leitung"]);
  });

  it("zeigt einer reinen Administration nur das Admin-Menü", () => {
    render(<HeaderUserNav permissions={["admin.access", "users.manage"]} />);
    expect(menuButtons()).toEqual(["Admin"]);
  });

  it("zeigt bei kombinierten Rollen beide Menüs getrennt nebeneinander", () => {
    render(
      <HeaderUserNav permissions={["gm.access", "admin.access", "users.manage", "users.browse"]} />,
    );
    expect(menuButtons()).toEqual(["Kampagne", "Leitung", "Admin"]);
  });

  it("zeigt einem reinen db-admin nur das Admin-Menü (DB-Recht genügt)", () => {
    render(<HeaderUserNav permissions={["sql_read"]} />);
    expect(menuButtons()).toEqual(["Admin"]);
  });

  it("zeigt ohne Staff-Rechte nur das Kampagnenmenü, wenn Leserecht besteht", () => {
    render(<HeaderUserNav permissions={["content.follow", "users.browse"]} />);
    expect(menuButtons()).toEqual(["Kampagne"]);
  });
});

// Charaktere, Inhalte, Dateien und Einstellungen liegen unter
// EINEM Pill „Profil" — gebaut wie Leitung/Admin. Vorher waren es drei
// einzelne Pills, die zusammen mit den Staff-Menüs und dem Logout die Zeile
// sprengten.
describe("HeaderUserNav: Profil-Menü", () => {
  it("führt Inhalte, Dateien und Einstellungen unter einem Pill zusammen", () => {
    render(<HeaderUserNav permissions={["users.browse"]} />);

    fireEvent.click(screen.getByRole("button", { name: /Profil/ }));
    expect(menuEintraege()).toEqual([
      "Meine Inhalte",
      "Meine Dateien",
      "Meine Notizen",
      "Einstellungen",
    ]);
  });

  it("verlinkt eigene Figuren unter Meine Charaktere", () => {
    render(<HeaderUserNav permissions={["users.browse"]} hasCharacters />);

    fireEvent.click(screen.getByRole("button", { name: /Profil/ }));
    expect(menuEintraege()).toEqual([
      "Meine Charaktere",
      "Meine Inhalte",
      "Meine Dateien",
      "Meine Notizen",
      "Einstellungen",
    ]);
    expect(screen.getByRole("menuitem", { name: "Meine Charaktere" }))
      .toHaveAttribute("href", "/user/characters");
  });

  // Sonst säße eine Spieler-Rolle ohne Akte in einer Sackgasse: Seit „Neuer
  // Charakter" aus „Meine Inhalte" ausgezogen ist, führt nur noch
  // /user/characters zum Anlege-Assistenten.
  it("zeigt ihn auch ohne eigene Figur, wenn die Rolle anlegen darf", () => {
    render(<HeaderUserNav permissions={["users.browse", "content.create"]} />);

    fireEvent.click(screen.getByRole("button", { name: /Profil/ }));
    expect(menuEintraege()).toEqual([
      "Meine Charaktere",
      "Meine Inhalte",
      "Meine Dateien",
      "Meine Notizen",
      "Einstellungen",
    ]);
  });

  // Eine reine Leserolle ohne Akte hätte dort nichts zu tun — und ein
  // Gast-Account darf gar nicht anlegen (content.create fehlt ihm).
  it("lässt ihn weg, wer weder Figur noch Anlege-Recht hat", () => {
    render(<HeaderUserNav permissions={["users.browse"]} />);

    fireEvent.click(screen.getByRole("button", { name: /Profil/ }));
    expect(menuEintraege()).not.toContain("Meine Charaktere");
  });
});

// Das Leitungs-Menü ist wie das Admin-Menü gegliedert — neun Einträge in
// einer flachen Liste waren nicht mehr überblickbar.
describe("HeaderUserNav: Gliederung des Leitungs-Menüs", () => {
  it("gruppiert die Einträge nach Aufgabe", () => {
    render(<HeaderUserNav permissions={["gm.access"]} />);

    fireEvent.click(screen.getByRole("button", { name: /Leitung/ }));
    const gruppen = screen
      .getAllByRole("group")
      .map((group) => group.getAttribute("aria-label"));
    expect(gruppen).toEqual([
      "Kampagne",
      "Charaktere",
      "Regelwerk",
      "Inhalte",
    ]);
  });

  it("hält die sechs Header-Plätze in der gewünschten Reihenfolge fest", () => {
    const { container } = render(
      <HeaderUserNav
        permissions={["gm.access", "admin.access", "users.manage", "users.browse"]}
      />,
    );
    const nav = container.querySelector(".lcars-usernav--header");
    const slots = [...(nav?.children ?? [])].map((item) =>
      [...item.classList].find((className) => className.startsWith("lcars-usernav-slot--")),
    );
    expect(slots).toEqual([
      "lcars-usernav-slot--profile",
      "lcars-usernav-slot--rules",
      "lcars-usernav-slot--gm",
      "lcars-usernav-slot--admin",
      "lcars-usernav-slot--help",
      "lcars-usernav-slot--logout",
    ]);
  });

  it("bietet Charaktere vor Steigerungsregeln und Katalogen im Kampagnenmenü an", () => {
    render(<HeaderUserNav permissions={["users.browse"]} />);
    expect(screen.getByRole("button", { name: /Kampagne/ })).toContainHTML(renderToStaticMarkup(<BookIcon />));
    fireEvent.click(screen.getByRole("button", { name: /Kampagne/ }));
    expect(menuEintraege()).toEqual(["Charaktere", "Steigerungsregeln", "Schwerpunkte", "Talente"]);
    expect(screen.getByRole("menuitem", { name: "Charaktere" })).toHaveAttribute("href", "/user/campaign/characters");
    expect(screen.getByRole("menuitem", { name: "Steigerungsregeln" })).toHaveAttribute("href", "/user/rules");
    expect(screen.getByRole("menuitem", { name: "Schwerpunkte" })).toHaveAttribute("href", "/user/rules/focuses");
    expect(screen.getByRole("menuitem", { name: "Talente" })).toHaveAttribute("href", "/user/rules/talents");
  });

  it.each([
    "/user/campaign/characters",
    "/user/campaign/characters/tuvok/sheet",
    "/user/rules/talents",
  ])("markiert das Kampagnenmenü auf %s als aktiv", (path) => {
    pathname.current = path;
    render(<HeaderUserNav permissions={["users.browse"]} />);

    expect(screen.getByRole("button", { name: "Kampagne" })).toHaveClass("lcars-menu-active");
    expect(screen.getByRole("button", { name: "Profil" })).not.toHaveClass("lcars-menu-active");
  });

  it("führt im Leitungs-Menü direkt zur Missionsverwaltung", () => {
    render(<HeaderUserNav permissions={["gm.access"]} />);

    fireEvent.click(screen.getByRole("button", { name: /Leitung/ }));
    expect(screen.getByRole("menuitem", { name: "Missionen" })).toHaveAttribute(
      "href",
      "/gm/missions",
    );
  });
});

// Die Anleitung steht seit v1.39 im Menü statt im Footer — als Link mit
// Fragezeichen, und nur hier, also nur für Angemeldete.
describe("HeaderUserNav: Hilfe", () => {
  it("führt als Link auf die Anleitung", () => {
    render(<HeaderUserNav permissions={["users.browse"]} />);

    expect(
      screen.getByRole("link", { name: "Hilfe" }).getAttribute("href"),
    ).toBe("/tutorial");
  });

  it("markiert sich auf der Anleitung selbst als aktiv", () => {
    pathname.current = "/tutorial";
    render(<HeaderUserNav permissions={["users.browse"]} />);

    expect(screen.getByRole("link", { name: "Hilfe" }).className).toContain(
      "lcars-menu-active",
    );
  });

  // Das Fragezeichen ist hier die eigentliche Beschriftung (siehe
  // header.css) — ohne Icon-Element bliebe im minimalistischen UI auf Mobile,
  // wo die Labels ausgeblendet sind, ein leerer Knopf stehen.
  it("trägt ein eigenes Icon-Element", () => {
    render(<HeaderUserNav permissions={["users.browse"]} />);

    const hilfe = screen.getByRole("link", { name: "Hilfe" });
    expect(hilfe.className).toContain("lcars-usernav-pill--help");
    expect(hilfe.querySelector(".lcars-usernav-icon--always svg")).not.toBeNull();
  });
});
