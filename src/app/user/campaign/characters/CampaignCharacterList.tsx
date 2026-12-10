"use client";

import { useState } from "react";
import Link from "next/link";
import type { CharacterListItem } from "@/lib/characters";
import { CHARACTER_STATUS_LABEL } from "@/lib/characterFormat";
import type { NewContentData } from "@/app/user/content/newContentData";
import NewDialogueModal from "@/app/user/dialogues/new/NewDialogueModal";

export default function CampaignCharacterList({
  userId,
  characters,
  dialogue,
}: {
  userId: number;
  characters: Pick<CharacterListItem, "id" | "slug" | "name" | "status">[];
  dialogue: NewContentData["dialogue"];
}) {
  const [partnerId, setPartnerId] = useState<number | null>(null);
  const partnerIds = new Set(dialogue?.partnerCharacters.map((character) => character.id));

  if (characters.length === 0) {
    return <p className="lcars-empty-state">Es gibt noch keine veröffentlichten Charaktere.</p>;
  }

  return (
    <>
      <ul className="flex flex-col gap-[8px]">
        {characters.map((character) => (
          <li
            key={character.id}
            className="flex flex-col gap-[12px] rounded-[8px] border border-lcars-border bg-lcars-surface p-[12px] md:flex-row md:items-center md:justify-between"
          >
            <div className="min-w-0">
              <h2 className="break-words">{character.name}</h2>
              <p className="lcars-text text-lcars-ink-dim text-sm">
                {CHARACTER_STATUS_LABEL[character.status]}
              </p>
            </div>
            <div className="flex flex-wrap gap-[8px]">
              <Link
                className="lcars-pill-btn--outline"
                href={`/user/campaign/characters/${encodeURIComponent(character.slug)}/sheet`}
                prefetch={false}
                aria-label={`Charakterbogen anzeigen für ${character.name}`}
              >
                Charakterbogen anzeigen
              </Link>
              {partnerIds.has(character.id) && (
                <button
                  type="button"
                  className="lcars-pill-btn--outline"
                  onClick={() => setPartnerId(character.id)}
                  aria-haspopup="dialog"
                  aria-label={`Gespräch starten mit ${character.name}`}
                >
                  Gespräch starten
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {partnerId !== null && dialogue && (
        <NewDialogueModal
          userId={userId}
          data={dialogue}
          initialPartnerId={partnerId}
          onClose={() => setPartnerId(null)}
        />
      )}
    </>
  );
}
