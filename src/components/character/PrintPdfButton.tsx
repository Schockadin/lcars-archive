"use client";

import { useState } from "react";

type PrintRequest = {
  id: number;
  phase: "loading" | "requested" | "unavailable";
};

export default function PrintPdfButton({ pdfUrl }: { pdfUrl: string }) {
  const [request, setRequest] = useState<PrintRequest | null>(null);

  function startPrint() {
    setRequest((previous) => ({
      id: (previous?.id ?? 0) + 1,
      phase: navigator.pdfViewerEnabled === false ? "unavailable" : "loading",
    }));
  }

  function printLoadedPdf(frame: HTMLIFrameElement, requestId: number) {
    let phase: PrintRequest["phase"] = "unavailable";
    try {
      const pdfWindow = frame.contentWindow;
      const contentType = frame.contentDocument?.contentType;
      // Eine abgelaufene Sitzung kann zu einer HTML-Seite umleiten.
      if (pdfWindow && (!contentType || contentType === "application/pdf")) {
        pdfWindow.focus();
        pdfWindow.print();
        phase = "requested";
      }
    } catch {
      // Manche PDF-Viewer sperren den programmatischen Druck.
    }
    setRequest((current) => current?.id === requestId ? { id: requestId, phase } : current);
  }

  return (
    <>
      <button type="button" className="lcars-pill-btn--outline" onClick={startPrint}>
        PDF drucken
      </button>
      {request && (
        <a className="lcars-pill-btn--outline" href={pdfUrl} target="_blank" rel="noopener">
          PDF öffnen
        </a>
      )}
      {request?.phase === "unavailable" && (
        <span role="status">Bitte öffne das PDF zum Drucken.</span>
      )}
      {request && request.phase !== "unavailable" && (
        // Der PDF-Viewer braucht einen gerenderten Frame. Er bleibt auch
        // nach print() gemountet, bis der Druck erneut angefordert wird.
        <iframe
          key={request.id}
          src={pdfUrl}
          title="Charakterbogen zum Drucken"
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 h-px w-px border-0 opacity-0"
          onLoad={(event) => {
            if (request.phase === "loading") {
              printLoadedPdf(event.currentTarget, request.id);
            }
          }}
        />
      )}
    </>
  );
}
