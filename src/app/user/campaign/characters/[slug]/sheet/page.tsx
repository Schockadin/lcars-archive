import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageMeta from "@/components/PageMeta";
import PersonnelFileView from "@/components/character/PersonnelFileView";
import PrintPdfButton from "@/components/character/PrintPdfButton";
import { getIngameYear } from "@/lib/campaign";
import { getPublishedCharacterStats } from "@/lib/characters";
import { requireNonGuest } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Charakterbogen",
  robots: { index: false, follow: false },
};

export default async function CampaignCharacterSheetPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireNonGuest();
  const { slug } = await params;
  const sheet = await getPublishedCharacterStats(slug);
  if (!sheet) notFound();

  const ingameYear = sheet.dateOfBirth ? await getIngameYear() : null;
  const pdfUrl = `/api/export/campaign-character-sheet/${encodeURIComponent(sheet.slug)}`;
  return (
    <div className="lcars-wide-column pf-preview-page">
      <PageMeta title={sheet.name} section="users" />
      <h1>Charakterbogen · {sheet.name}</h1>
      <div className="lcars-text flex flex-wrap items-center gap-[8px]">
        <a href={pdfUrl} className="lcars-pill-btn--outline" download>
          PDF herunterladen
        </a>
        <PrintPdfButton pdfUrl={`${pdfUrl}?inline=1`} />
      </div>
      <article className="mb-[10px]">
        <PersonnelFileView
          characterName={sheet.name}
          rank={sheet.rank}
          species={sheet.species}
          appearance={sheet.appearance}
          dateOfBirth={sheet.dateOfBirth}
          ingameYear={ingameYear}
          portrait={sheet.portrait}
          portraitCrop={sheet.portraitCrop}
          stats={sheet.stats}
        />
      </article>
    </div>
  );
}
