"use client";
import { useState } from "react";
import ModalOverlay from "@/components/ModalOverlay";
import { createMissionRagNoteAction, getNoteTargetsAction } from "./actions";
import type { NoteTarget } from "@/lib/contentNotes";

export default function RagNoteButton({
  onCreated,
}: {
  onCreated: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [missions, setMissions] = useState<NoteTarget[]>([]);
  const [mission, setMission] = useState("");
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function begin() {
    setOpen(true);
    setError("");
    setBusy(true);
    try {
      setMissions(
        (await getNoteTargetsAction()).filter(
          (item) => item.type === "mission",
        ),
      );
    } catch {
      setError("Missionen konnten nicht geladen werden.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await createMissionRagNoteAction(mission, question);
      if (result.error) setError(result.error);
      else {
        await onCreated();
        setOpen(false);
        setQuestion("");
      }
    } catch {
      setError("Die Notiz konnte nicht erzeugt werden.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="lcars-pill-btn--outline" onClick={() => void begin()}>
        Notiz aus Missionslogs erstellen
      </button>
      {open && (
        <ModalOverlay
          title="Notiz aus Missionslogs"
          onClose={() => setOpen(false)}
        >
          <p>
            Der Datenbank-Assistent durchsucht sichtbare Einsatzberichte und
            Session-Logs dieser Mission. Die Anfrage kann bis zu einer Minute
            dauern. Die erzeugte Notiz ist zunächst nur für dich sichtbar.
          </p>
          <form
            onSubmit={(event) => void submit(event)}
            className="flex flex-col gap-[12px]"
          >
            <label>
              Mission{" "}
              <select
                className="lcars-input"
                required
                value={mission}
                onChange={(event) => setMission(event.target.value)}
              >
                <option value="">Mission auswählen</option>
                {missions.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Welche Fakten suchst du?{" "}
              <textarea
                className="lcars-input"
                required
                maxLength={1000}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
            </label>
            <button className="lcars-pill-btn" disabled={busy}>
              {busy ? "Wird erstellt…" : "Private Notiz erstellen"}
            </button>
          </form>
          {error && <p role="alert">{error}</p>}
        </ModalOverlay>
      )}
    </>
  );
}
