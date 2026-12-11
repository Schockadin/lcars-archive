import { getIngameYear } from "@/lib/campaign";
import { resolveCharacterSheetPortrait } from "@/lib/pdf/characterSheetPortrait";
import { getPublishedCharacterStats } from "@/lib/characters";
import { requireNonGuest } from "@/lib/dal";
import { renderPersonnelFilePdf } from "@/lib/pdf/CharacterSheetPdfDocument";
import { slugifyBase } from "@/lib/slug";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  await requireNonGuest();
  const { slug } = await params;
  const sheet = await getPublishedCharacterStats(slug);
  if (!sheet) {
    return new Response("Charakter nicht gefunden.", { status: 404 });
  }

  const [ingameYear, portrait] = await Promise.all([
    sheet.dateOfBirth ? getIngameYear() : null,
    resolveCharacterSheetPortrait(sheet.id, sheet.portrait),
  ]);
  const pdf = await renderPersonnelFilePdf({
    name: sheet.name,
    rank: sheet.rank,
    species: sheet.species,
    appearance: sheet.appearance,
    dateOfBirth: sheet.dateOfBirth,
    ingameYear,
    portrait,
    portraitCrop: sheet.portraitCrop,
    stats: sheet.stats,
  });

  const inline = new URL(request.url).searchParams.get("inline") === "1";
  const disposition = inline ? "inline" : "attachment";
  const filename = `charakterbogen-${slugifyBase(sheet.name)}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
