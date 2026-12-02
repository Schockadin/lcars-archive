"use client";

import { useEffect, useState } from "react";
import {
  addNoteCommentAction,
  listNoteCommentsAction,
} from "@/app/user/notes/actions";

type Comment = Awaited<ReturnType<typeof listNoteCommentsAction>>[number];

export default function NoteComments({ noteId }: { noteId: number }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    listNoteCommentsAction(noteId)
      .then((items) => {
        if (active) setComments(items);
      })
      .catch(() => {
        if (active) setError("Kommentare konnten nicht geladen werden.");
      });
    return () => {
      active = false;
    };
  }, [noteId]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await addNoteCommentAction(noteId, body);
      if (result.error) setError(result.error);
      else {
        setBody("");
        setComments(await listNoteCommentsAction(noteId));
      }
    } catch {
      setError("Kommentar konnte nicht gespeichert werden.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="mt-[12px] flex flex-col gap-[8px]"
      aria-label="Kommentare"
    >
      <h3 className="lcars-eyebrow">Kommentare</h3>
      {comments.map((comment) => (
        <div key={comment.id}>
          <span className="text-lcars-ink-dim text-[12px]">
            {comment.author_name ?? "Unbekannt"}
          </span>
          <p className="whitespace-pre-wrap">{comment.body}</p>
        </div>
      ))}
      <form
        onSubmit={(event) => void submit(event)}
        className="flex flex-col gap-[6px]"
      >
        <label htmlFor={`note-comment-${noteId}`}>Kommentar</label>
        <textarea
          id={`note-comment-${noteId}`}
          className="lcars-input"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          required
        />
        <button className="lcars-pill-btn self-start" disabled={busy}>
          Kommentieren
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
