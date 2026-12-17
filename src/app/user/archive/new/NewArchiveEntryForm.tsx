"use client";
import ContentEditor from "@/components/ContentEditor/ContentEditor";
import {
  archiveEntryAction,
  type ArchiveEntryFormState,
} from "../_shared/contentAction";
import { archiveEntryHeadFields } from "../_shared/archiveEntryHeadFields";
import ArchiveMetadataSlot from "../_shared/ArchiveMetadataSlot";
import { MarkdownFormatHint } from "@/app/_shared/MarkdownHint";
import type { ArchiveCategory } from "@/types/archive";

const initialState: ArchiveEntryFormState = {};

export default function NewArchiveEntryForm({
  userId,
  draftOnCreate = false,
  // Vorgewählte Kategorie (siehe page.tsx) — änderbar wie jede andere.
  initialCategory = "other",
}: {
  userId: number;
  draftOnCreate?: boolean;
  initialCategory?: Exclude<ArchiveCategory, "dialogue">;
}) {
  return (
    <ContentEditor
      mode="create"
      action={archiveEntryAction}
      initialState={initialState}
      hiddenFields={{ userId }}
      headFields={archiveEntryHeadFields}
      defaults={{ category: initialCategory, autoUpdate: "enabled" }}
      metadataSlot={
        <ArchiveMetadataSlot
          idPrefix="archive-entry"
          categorySelectId="archive-entry-category"
          initialCategory={initialCategory}
        />
      }
      idPrefix="archive-entry"
      draftScope="archive-entry:new"
      draftOnCreate={draftOnCreate ? "archive" : undefined}
      bodyLabel="Inhalt"
      bodyHint={<MarkdownFormatHint />}
      bodyRequired
      bodyLarge
      submitLabel="Speichern"
      submitPendingLabel="Speichern…"
    />
  );
}
