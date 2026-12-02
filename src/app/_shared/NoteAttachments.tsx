"use client";
import { useEffect, useState } from "react";
import {
  deleteNoteAttachmentAction,
  listNoteAttachmentsAction,
  uploadNoteAttachmentAction,
} from "@/app/user/notes/actions";

type Attachment = Awaited<ReturnType<typeof listNoteAttachmentsAction>>[number];
export default function NoteAttachments({
  noteId,
  canEdit,
}: {
  noteId: number;
  canEdit: boolean;
}) {
  const [files, setFiles] = useState<Attachment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    listNoteAttachmentsAction(noteId)
      .then((rows) => {
        if (active) setFiles(rows);
      })
      .catch(() => {
        if (active) setError("Anhänge konnten nicht geladen werden.");
      });
    return () => {
      active = false;
    };
  }, [noteId]);
  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      const data = new FormData(form);
      data.set("noteId", String(noteId));
      const result = await uploadNoteAttachmentAction(data);
      if (result.error) setError(result.error);
      else {
        form.reset();
        setFiles(await listNoteAttachmentsAction(noteId));
      }
    } catch {
      setError("Der Anhang konnte nicht gespeichert werden.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: number) {
    setBusy(true);
    setError("");
    try {
      const result = await deleteNoteAttachmentAction(noteId, id);
      if (result.error) setError(result.error);
      else setFiles(await listNoteAttachmentsAction(noteId));
    } catch {
      setError("Der Anhang konnte nicht gelöscht werden.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mt-[12px] flex flex-col gap-[6px]" aria-label="Anhänge">
      <h3 className="lcars-eyebrow">Anhänge</h3>
      <ul>
        {files.map((file) => (
          <li key={file.id}>
            <a
              className="text-lcars-primary-ink underline"
              href={`/api/note-attachments/${file.id}`}
            >
              {file.file_name}
            </a>{" "}
            ({Math.ceil(file.size_bytes / 1024)} KB)
            {canEdit && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void remove(file.id)}
                aria-label={`${file.file_name} löschen`}
              >
                {" "}
                ×
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <form
          onSubmit={(event) => void upload(event)}
          className="flex flex-wrap gap-[6px]"
        >
          <label>
            Datei (max. 5 MB) <input name="file" type="file" required />
          </label>
          <button className="lcars-pill-btn--outline" disabled={busy}>
            Hinzufügen
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
