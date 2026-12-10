import type { Metadata } from "next";
import PageMeta from "@/components/PageMeta";
import { getCharacterListItems } from "@/lib/characters";
import { requireNonGuest } from "@/lib/dal";
import { getRoleMap } from "@/lib/roles";
import { loadNewContentData } from "@/app/user/content/newContentData";
import CampaignCharacterList from "./CampaignCharacterList";

export const metadata: Metadata = {
  title: "Charaktere · Kampagne",
  robots: { index: false, follow: false },
};

export default async function CampaignCharactersPage() {
  const user = await requireNonGuest();
  const [characters, roleMap] = await Promise.all([getCharacterListItems(), getRoleMap()]);
  const { dialogue } = await loadNewContentData(
    user,
    characters.filter((character) => character.player_id === user.id),
    roleMap,
    { dialogue: true, sessionPlan: false },
  );

  return (
    <>
      <PageMeta title="Charaktere" section="users" />
      <article className="mb-[10px] lcars-wide-column flex flex-col gap-[16px]">
        <h1>Charaktere</h1>
        <CampaignCharacterList
          userId={user.id}
          characters={characters.map(({ id, slug, name, status }) => ({ id, slug, name, status }))}
          dialogue={dialogue}
        />
      </article>
    </>
  );
}
