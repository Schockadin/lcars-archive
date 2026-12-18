"use server";

import { requireAdmin } from "@/lib/dal";
import { approveArchiveUpdate, ArchiveUpdateUnavailableError, hasArchiveUpdateConfig, previewArchiveUpdateStep } from "@/lib/archiveUpdates";
import { validArchiveUpdateCursor, validMissionSelection } from "@/lib/archiveUpdateFormat";
import type { ArchiveUpdateCursor, ArchiveUpdatePreview } from "@/lib/archiveUpdateTypes";

export async function previewArchiveUpdateAction(
  missionIds: number[],
  after: ArchiveUpdateCursor | null,
): Promise<{ preview: ArchiveUpdatePreview } | { error: string }> {
  const admin = await requireAdmin();
  if (!validMissionSelection(missionIds)) return { error: "Bitte mindestens eine gültige Mission auswählen." };
  if (after !== null && !validArchiveUpdateCursor(after)) return { error: "Ungültige Position in der Vorschau." };
  if (!hasArchiveUpdateConfig()) return { error: "OpenAI ist für die Archiv-Aktualisierung nicht konfiguriert." };
  try {
    return { preview: await previewArchiveUpdateStep([...new Set(missionIds)], after, admin.id) };
  } catch (error) {
    if (error instanceof ArchiveUpdateUnavailableError) return { error: error.message };
    throw error;
  }
}

export async function approveArchiveUpdateAction(tokens: string[]) {
  const admin = await requireAdmin();
  return approveArchiveUpdate(tokens, admin.id);
}
