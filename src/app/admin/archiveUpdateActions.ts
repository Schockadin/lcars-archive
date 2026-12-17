"use server";

import { requireAdmin } from "@/lib/dal";
import { ArchiveUpdateUnavailableError, hasArchiveUpdateConfig, runArchiveUpdateStep, type ArchiveUpdateResult } from "@/lib/archiveUpdates";
import { validMissionSelection } from "@/lib/archiveUpdateFormat";

export async function archiveUpdateStepAction(missionIds: number[]): Promise<{ result?: ArchiveUpdateResult; error?: string }> {
  const admin = await requireAdmin();
  if (!validMissionSelection(missionIds)) return { error: "Bitte mindestens eine gültige Mission auswählen." };
  if (!hasArchiveUpdateConfig()) return { error: "OpenAI ist für die Archiv-Aktualisierung nicht konfiguriert." };
  try {
    return { result: await runArchiveUpdateStep([...new Set(missionIds)], admin.id) };
  } catch (error) {
    if (error instanceof ArchiveUpdateUnavailableError) return { error: error.message };
    throw error;
  }
}
