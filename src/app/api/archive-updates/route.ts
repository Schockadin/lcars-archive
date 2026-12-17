import { ArchiveUpdateUnavailableError, hasArchiveUpdateConfig, runArchiveUpdateStep } from "@/lib/archiveUpdates";

export const maxDuration = 30;

// Nur der Scheduler darf diese Mutation ohne Benutzerkonto auslösen.
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasArchiveUpdateConfig()) {
    return Response.json({ error: "OpenAI ist für die Archiv-Aktualisierung nicht konfiguriert." }, { status: 503 });
  }
  try {
    return Response.json({ result: await runArchiveUpdateStep(null, null) });
  } catch (error) {
    if (error instanceof ArchiveUpdateUnavailableError) {
      console.error("Archiv-KI-Aktualisierung unterbrochen", error.message);
      return Response.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
