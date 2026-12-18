"use client";

import { useState } from "react";
import type { ArchiveUpdateCursor, ArchiveUpdateIssue, ArchiveUpdateProposal } from "@/lib/archiveUpdateTypes";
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

function ArchiveUpdateIssues({ issues }: { issues: ArchiveUpdateIssue[] }) {
  if (!issues.length) return null;
  return (
    <details className="lcars-panel border border-lcars-border p-[12px]">
      <summary className="cursor-pointer font-bold text-lcars-quinary-ink" aria-live="polite">
        {issues.length} Fehler · Details
      </summary>
      <ul className="mt-[8px] flex list-none flex-col divide-y divide-lcars-border p-0">
        {issues.map((issue, index) => (
          <li key={index} className="py-[8px]">
            {issue.entryHref && <a className="font-bold" href={issue.entryHref}>{issue.entryTitle}</a>}
            {issue.sourceHref && (
              <a className="block text-[13px]" href={issue.sourceHref}>{issue.sourceLabel}</a>
            )}
            <p>{issue.message}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function ArchiveUpdatePanel({ missions, configured }: {
  missions: { id: number; title: string }[];
  configured: boolean;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState<"preview" | "save" | null>(null);
  const [status, setStatus] = useState("");
  const [issues, setIssues] = useState<ArchiveUpdateIssue[]>([]);
  const [proposals, setProposals] = useState<ArchiveUpdateProposal[]>([]);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const groups = groupByEntry(proposals);
  const selectedProposals = proposals.filter((proposal) => !excluded.has(proposal.token));
  const selectedCount = selectedProposals.length;

  function reportIssue(issue: ArchiveUpdateIssue) {
    setIssues((previous) => [...previous, issue]);
  }

  async function preview() {
    setBusy("preview");
    setProposals([]);
    setExcluded(new Set());
    setIssues([]);
    setStatus("Prüfung gestartet …");
    let cursor: ArchiveUpdateCursor | null = null;
    let checked = 0;
    let proposed = 0;
    const progress = () => `${checked} geprüft · ${proposed} ${proposed === 1 ? "Vorschlag" : "Vorschläge"}`;
    try {
      for (;;) {
        const step = await previewArchiveUpdateAction(selected, cursor);
        if ("error" in step) {
          setStatus(`Vorschau unterbrochen · ${progress()}`);
          reportIssue({ message: step.error });
          return;
        }
        if (step.preview.result === "done") {
          setStatus(`Vorschau fertig · ${progress()}`);
          return;
        }
        const result = step.preview;
        cursor = result.cursor;
        checked++;
        if (result.result === "proposal") {
          proposed++;
          setProposals((previous) => [...previous, result.proposal]);
        }
        if (result.result === "failed") reportIssue(result.issue);
        setStatus(progress());
      }
    } catch {
      setStatus(`Vorschau unterbrochen · ${progress()}`);
      reportIssue({ message: "Die Prüfung konnte nicht fortgesetzt werden. Du kannst die Vorschau erneut erstellen." });
    } finally {
      setBusy(null);
    }
  }

  async function approve() {
    setBusy("save");
    setStatus("Bestätigte Ergänzungen werden gespeichert …");
    const selectedGroups = groupByEntry(selectedProposals);
    let saved = 0;
    try {
      for (const group of selectedGroups) {
        const { entryId, entryTitle, entryHref } = group[0];
        const result = await approveArchiveUpdateAction(group.map((proposal) => proposal.token));
        if (result === "updated") saved++;
        else reportIssue({ entryTitle, entryHref, message: "Für diesen Eintrag ist eine neue Vorschau nötig." });
        setProposals((previous) => previous.filter((proposal) => proposal.entryId !== entryId));
        setStatus(`Speichern läuft · ${saved} von ${selectedGroups.length} Archiv-Einträgen ergänzt`);
      }
    } catch {
      reportIssue({ message: "Das Speichern wurde unterbrochen. Prüfe die verbleibenden Vorschläge erneut." });
    } finally {
      setStatus(saved === 1 ? "1 Archiv-Eintrag ergänzt." : `${saved} Archiv-Einträge ergänzt.`);
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-[12px]">
      <p className="text-lcars-ink-dim text-[13px]">
        Prüft die öffentlichen Logbücher der ausgewählten Missionen auf neue
        Informationen zu darin verlinkten Datenbank-Einträgen. Die Vorschau
        zeigt Eintrag, Quelle und den vorgeschlagenen Text. Änderungen werden
        erst nach deiner Bestätigung gespeichert.
      </p>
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
      <ArchiveUpdateIssues issues={configured ? issues : [
        { message: "OpenAI ist für die Archiv-Aktualisierung nicht konfiguriert." },
        ...issues,
      ]} />
      {proposals.length > 0 && (
        <fieldset disabled={Boolean(busy)} className="flex min-w-0 flex-col gap-[16px]">
          <legend className="font-bold">Vorgeschlagene Ergänzungen</legend>
          {groups.map((group) => {
            const { entryId, entryHref, entryTitle } = group[0];
            const included = group.filter((proposal) => !excluded.has(proposal.token)).length;
            return (
              <section key={entryId} className="lcars-panel min-w-0 overflow-hidden border border-lcars-border">
                <header className="flex flex-wrap items-baseline justify-between gap-x-[16px] gap-y-[4px] border-b border-lcars-border bg-lcars-surface-2 px-[16px] py-[12px]">
                  <h3 className="text-lcars-primary-ink">
                    <a href={entryHref} target="_blank" rel="noreferrer">{entryTitle}</a>
                  </h3>
                  <span className="text-[13px]">{included} von {group.length} ausgewählt</span>
                </header>
                <ul className="m-0 list-none divide-y divide-lcars-border p-0">
                  {group.map((proposal) => (
                    <li key={proposal.token} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-[12px] gap-y-[6px] px-[16px] py-[12px]">
                      <input id={`archive-proposal-${entryId}-${proposal.sourceId}`} type="checkbox" className="mt-[5px]"
                        checked={!excluded.has(proposal.token)} onChange={(event) => {
                          const checked = event.target.checked;
                          setExcluded((previous) => {
                            const next = new Set(previous);
                            if (checked) next.delete(proposal.token);
                            else next.add(proposal.token);
                            return next;
                          });
                        }} />
                      <label className="cursor-pointer break-words whitespace-pre-wrap" htmlFor={`archive-proposal-${entryId}-${proposal.sourceId}`}>
                        {proposal.addition}
                      </label>
                      <a href={proposal.sourceHref} target="_blank" rel="noreferrer" className="col-start-2 text-[13px]">
                        Quelle: {proposal.sourceLabel}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <div className="flex flex-wrap gap-[8px]">
            <button type="button" onClick={approve} disabled={selectedCount === 0}
              className="lcars-pill-btn disabled:opacity-50">
              {selectedCount === 1 ? "1 Ergänzung bestätigen und speichern" : `${selectedCount} Ergänzungen bestätigen und speichern`}
            </button>
            <button type="button" className="lcars-pill-btn--outline" onClick={() => {
              setProposals([]);
              setExcluded(new Set());
              setStatus("Vorschau verworfen.");
              setIssues([]);
            }}>Vorschau verwerfen</button>
          </div>
        </fieldset>
      )}
    </div>
  );
}
