import sql from "@/lib/db";
import { getViewer } from "@/lib/visibility";
import { listNotesForUser } from "@/lib/contentNotes";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const viewer = await getViewer();
  if (!viewer) return new Response(null, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0)
    return new Response(null, { status: 404 });
  const [row] = await sql<
    { note_id: number; file_name: string; data: Buffer }[]
  >`
    SELECT note_id, file_name, data FROM content_note_attachments WHERE id = ${id}
  `;
  if (
    !row ||
    !(await listNotesForUser(viewer)).some((note) => note.id === row.note_id)
  )
    return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(row.file_name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
