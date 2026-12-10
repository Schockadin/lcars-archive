import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageMeta from "@/components/PageMeta";
import PersonnelFileView from "@/components/character/PersonnelFileView";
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
  return (
    <div className="lcars-wide-column pf-preview-page">
      <PageMeta title={sheet.name} section="users" />
      <h1>Charakterbogen · {sheet.name}</h1>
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
