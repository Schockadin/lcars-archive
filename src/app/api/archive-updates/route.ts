import { hasArchiveUpdateConfig, runArchiveUpdateStep } from "@/lib/archiveUpdates";

export const maxDuration = 30;

// Nur der Scheduler darf diese Mutation ohne Benutzerkonto auslösen.
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasArchiveUpdateConfig()) {
    return Response.json({ error: "Workers AI nicht konfiguriert" }, { status: 503 });
  }
  return Response.json({ result: await runArchiveUpdateStep(null, null) });
}
