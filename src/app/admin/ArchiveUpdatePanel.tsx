"use client";

import { useState } from "react";
import type { ArchiveUpdateCursor, ArchiveUpdateProposal } from "@/lib/archiveUpdateTypes";
import { approveArchiveUpdateAction, previewArchiveUpdateAction } from "./archiveUpdateActions";

function groupByEntry(proposals: ArchiveUpdateProposal[]) {
  const entries = new Map<number, ArchiveUpdateProposal[]>();
  for (const proposal of proposals) {
    const group = entries.get(proposal.entryId);
    if (group) group.push(proposal);
    else entries.set(proposal.entryId, [proposal]);
  }
  return [...entries.values()];
}

export default function ArchiveUpdatePanel({ missions, configured }: {
  missions: { id: number; title: string }[];
  configured: boolean;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState<"preview" | "save" | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [proposals, setProposals] = useState<ArchiveUpdateProposal[]>([]);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const selectedCount = proposals.filter((proposal) => !excluded.has(proposal.token)).length;

  async function preview() {
    setBusy("preview");
    setProposals([]);
    setExcluded(new Set());
    setError("");
    setStatus("Prüfung gestartet …");
    let cursor: ArchiveUpdateCursor | null = null;
    let checked = 0;
    let proposed = 0;
    let failed = 0;
    try {
      for (;;) {
        const step = await previewArchiveUpdateAction(selected, cursor);
        if ("error" in step) {
          setStatus(`Vorschau unterbrochen: ${checked} geprüft · ${proposed} Vorschläge · ${failed} Fehler`);
          setError(step.error);
          return;
        }
        if (step.preview.result === "done") {
          setStatus(`Vorschau fertig: ${checked} geprüft · ${proposed} Vorschläge · ${failed} Fehler`);
          return;
        }
        const result = step.preview;
        cursor = result.cursor;
        checked++;
        if (result.result === "proposal") {
          proposed++;
          setProposals((previous) => [...previous, result.proposal]);
        }
        if (result.result === "failed") failed++;
        setStatus(`${checked} geprüft · ${proposed} Vorschläge · ${failed} Fehler`);
      }
    } catch {
      setStatus(`Vorschau unterbrochen: ${checked} geprüft · ${proposed} Vorschläge · ${failed} Fehler`);
      setError("Prüfung unterbrochen. Du kannst die Vorschau erneut erstellen.");
    } finally {
      setBusy(null);
    }
  }

  async function approve() {
    setBusy("save");
    setStatus("Bestätigte Ergänzungen werden gespeichert …");
    setError("");
    let saved = 0;
    const outdated: string[] = [];
    try {
      for (const group of groupByEntry(proposals.filter((proposal) => !excluded.has(proposal.token)))) {
        const { entryId, entryTitle } = group[0];
        const result = await approveArchiveUpdateAction(group.map((proposal) => proposal.token));
        if (result === "updated") saved += group.length;
        else outdated.push(entryTitle);
        setProposals((previous) => previous.filter((proposal) => proposal.entryId !== entryId));
        setStatus(saved === 1 ? "1 Ergänzung gespeichert." : `${saved} Ergänzungen gespeichert.`);
      }
    } catch {
      setError("Das Speichern wurde unterbrochen. Prüfe die verbleibenden Vorschläge erneut.");
    } finally {
      setStatus(saved === 1 ? "1 Ergänzung gespeichert." : `${saved} Ergänzungen gespeichert.`);
      if (outdated.length) {
        setError((message) => [message,
          `Für diese Einträge ist eine neue Vorschau nötig: ${outdated.join(", ")}.`
        ].filter(Boolean).join(" "));
      }
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-[12px]">
      <p className="text-lcars-ink-dim text-[13px]">
        Prüft die öffentlichen Logbücher und Missionsereignisse der ausgewählten Missionen
        auf neue Informationen für bestehende Datenbank-Einträge. Die Vorschau
        zeigt Eintrag, Quelle und den vorgeschlagenen Text. Änderungen werden
        erst nach deiner Bestätigung gespeichert.
      </p>
      {!configured && <p role="alert">OpenAI ist für die Archiv-Aktualisierung nicht konfiguriert.</p>}
      <fieldset disabled={Boolean(busy) || !configured || proposals.length > 0} className="flex flex-col gap-[8px]">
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
      <button type="button" onClick={preview}
        disabled={Boolean(busy) || !configured || selected.length === 0 || proposals.length > 0}
        className="lcars-pill-btn--outline self-start disabled:opacity-50">
        {busy === "preview" ? "Prüfung läuft …" : "Vorschau erstellen"}
      </button>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert" className="text-lcars-quinary-ink">{error}</p>}
      {proposals.length > 0 && (
        <fieldset disabled={Boolean(busy)} className="flex flex-col gap-[12px]">
          <legend className="font-bold">Vorgeschlagene Ergänzungen</legend>
          {groupByEntry(proposals).map((group) => (
            <section key={group[0].entryId} className="flex flex-col gap-[8px]">
              <h3><a href={group[0].entryHref} target="_blank" rel="noreferrer">{group[0].entryTitle}</a></h3>
              <ul className="flex flex-col gap-[8px]">
                {group.map((proposal) => (
                  <li key={proposal.token}>
                    <label className="flex items-start gap-[8px]">
                      <input type="checkbox" checked={!excluded.has(proposal.token)} onChange={(event) => {
                        const checked = event.target.checked;
                        setExcluded((previous) => {
                          const next = new Set(previous);
                          if (checked) next.delete(proposal.token);
                          else next.add(proposal.token);
                          return next;
                        });
                      }} />
                      <span className="whitespace-pre-wrap">{proposal.addition}</span>
                    </label>
                    <a href={proposal.sourceHref} target="_blank" rel="noreferrer" className="text-[13px]">
                      Quelle: {proposal.sourceLabel}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div className="flex flex-wrap gap-[8px]">
            <button type="button" onClick={approve} disabled={selectedCount === 0}
              className="lcars-pill-btn disabled:opacity-50">
              {selectedCount === 1 ? "1 Ergänzung bestätigen und speichern" : `${selectedCount} Ergänzungen bestätigen und speichern`}
            </button>
            <button type="button" className="lcars-pill-btn--outline" onClick={() => {
              setProposals([]);
              setExcluded(new Set());
              setStatus("Vorschau verworfen.");
              setError("");
            }}>Vorschau verwerfen</button>
          </div>
        </fieldset>
      )}
    </div>
  );
}
