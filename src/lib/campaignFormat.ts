// React-/DB-freie Kampagnen-Helfer — importierbar aus Client-Komponenten und
// Tests (anders als campaign.ts, das "server-only" ist, weil es die DB
// anspricht). Gleiches Muster wie archiveFormat.ts vs. archive.ts.

// Leitet aus einem Geburtsdatum (ISO YYYY-MM-DD) und dem aktuellen
// Ingame-Jahr das Alter in Jahren ab. Da das Ingame-Jahr nur eine Jahreszahl
// ist (kein Monat/Tag), rechnet die Ableitung bewusst grob auf Jahresbasis:
// Alter = Ingame-Jahr − Geburtsjahr. Ist eins von beidem nicht gesetzt oder
// das Ergebnis negativ (Geburt liegt nach dem Ingame-Jahr), wird null
// zurückgegeben.
export function inferAgeFromDateOfBirth(
  dateOfBirth: string | null | undefined,
  ingameYear: number | null | undefined,
): number | null {
  if (typeof dateOfBirth !== "string" || !dateOfBirth || ingameYear == null) return null;
  const birthYear = Number(dateOfBirth.slice(0, 4));
  if (!Number.isInteger(birthYear)) return null;
  const age = ingameYear - birthYear;
  return age >= 0 ? age : null;
}

export function formatDateOfBirth(
  dateOfBirth: string | null | undefined,
  age: number | null | undefined,
): string | null {
  if (typeof dateOfBirth !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return null;
  const date = new Date(`${dateOfBirth}T00:00:00Z`);
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== dateOfBirth) {
    return null;
  }
  const [year, month, day] = dateOfBirth.split("-");
  const formattedDate = `${day}.${month}.${year}`;
  return age == null ? formattedDate : `${formattedDate} (${age} ${age === 1 ? "Jahr" : "Jahre"})`;
}
