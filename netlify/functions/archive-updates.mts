// Netlify führt Scheduled Functions nur auf veröffentlichten Deploys aus.
// Der geschützte App-Endpoint übernimmt DB, KI und Next-Cache-Invalidierung.
export default async function archiveUpdates() {
  const baseUrl = process.env.URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!baseUrl || !secret) {
    console.error("Archiv-Updates: URL oder REVALIDATE_SECRET fehlt.");
    return new Response(null, { status: 503 });
  }
  const response = await fetch(new URL("/api/archive-updates", baseUrl), {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
    redirect: "error",
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`Archiv-Updates: HTTP ${response.status}`);
  return new Response(null, { status: 200 });
}

export const config = { schedule: "* * * * *" };
