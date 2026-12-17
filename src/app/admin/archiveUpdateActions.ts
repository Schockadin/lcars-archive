"use server";

import { requireAdmin } from "@/lib/dal";
import { hasArchiveUpdateConfig, runArchiveUpdateStep, type ArchiveUpdateResult } from "@/lib/archiveUpdates";
import { validMissionSelection } from "@/lib/archiveUpdateFormat";

export async function archiveUpdateStepAction(missionIds: number[]): Promise<{ result?: ArchiveUpdateResult; error?: string }> {
  const admin = await requireAdmin();
  if (!validMissionSelection(missionIds)) return { error: "Bitte mindestens eine gültige Mission auswählen." };
  if (!hasArchiveUpdateConfig()) return { error: "Cloudflare Workers AI ist nicht konfiguriert." };
  return { result: await runArchiveUpdateStep([...new Set(missionIds)], admin.id) };
}
