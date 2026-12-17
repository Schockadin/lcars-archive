"use client";

import { useState } from "react";
import { archiveUpdateStepAction } from "./archiveUpdateActions";

export default function ArchiveUpdatePanel({ missions, configured }: {
  missions: { id: number; title: string }[];
  configured: boolean;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function run() {
    setRunning(true);
    setError("");
    setStatus("Prüfung gestartet …");
    let checked = 0;
    let updated = 0;
    let failed = 0;
    try {
      for (;;) {
        const { result, error: stepError } = await archiveUpdateStepAction(selected);
        if (stepError || !result) {
          setStatus(`Unterbrochen: ${checked} geprüft · ${updated} ergänzt · ${failed} Fehler`);
          setError(stepError ?? "Keine Antwort vom Skript.");
          return;
        }
        if (result === "done") {
          setStatus(`Fertig: ${checked} Quellen-Ziel-Paare geprüft, ${updated} Ergänzungen, ${failed} Fehler.`);
          if (failed) setError("Fehlgeschlagene Paare können nach 15 Minuten erneut geprüft werden.");
          return;
        }
        if (result === "conflict") continue;
        checked++;
        if (result === "updated") updated++;
        if (result === "failed") failed++;
        setStatus(`${checked} geprüft · ${updated} ergänzt · ${failed} Fehler`);
      }
    } catch {
      setError("Der Lauf wurde unterbrochen. Du kannst ihn erneut starten; bereits geprüfte Quellfassungen bleiben gespeichert.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="flex flex-col gap-[12px]">
      <p className="text-lcars-ink-dim text-[13px]">
        Prüft die öffentlichen Logbücher und Missionsereignisse der ausgewählten Missionen
        auf neue Informationen für bestehende Datenbank-Einträge. Opt-out,
        Entwürfe und bereits geprüfte Quellfassungen werden berücksichtigt.
        Änderungen werden direkt gespeichert; der bisherige Text bleibt erhalten.
      </p>
      {!configured && <p role="alert">OpenAI ist für die Archiv-Aktualisierung nicht konfiguriert.</p>}
      <fieldset disabled={running || !configured} className="flex flex-col gap-[8px]">
        <legend className="font-bold">Missionen</legend>
        <div className="flex gap-[8px] flex-wrap">
          <button type="button" className="lcars-pill-btn--outline" onClick={() => setSelected(missions.map((m) => m.id))}>Alle auswählen</button>
          <button type="button" className="lcars-pill-btn--outline" onClick={() => setSelected([])}>Auswahl aufheben</button>
        </div>
        <div className="max-h-[280px] overflow-y-auto flex flex-col gap-[6px]">
          {missions.map((mission) => (
            <label key={mission.id} className="flex items-center gap-[8px]">
              <input type="checkbox" checked={selected.includes(mission.id)} onChange={(event) =>
                setSelected((previous) => event.target.checked
                  ? [...previous, mission.id] : previous.filter((id) => id !== mission.id))}
              />
              {mission.title}
            </label>
          ))}
          {!missions.length && <p>Keine veröffentlichten Missionen vorhanden.</p>}
        </div>
      </fieldset>
      <button type="button" onClick={run} disabled={running || !configured || selected.length === 0}
        className="lcars-pill-btn--outline self-start disabled:opacity-50">
        {running ? "Prüfung läuft …" : "Datenbank aktualisieren"}
      </button>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert" className="text-lcars-quinary-ink">{error}</p>}
    </div>
  );
}
