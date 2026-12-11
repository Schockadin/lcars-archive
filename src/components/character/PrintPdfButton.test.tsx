import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import PrintPdfButton from "./PrintPdfButton";

const pdfUrl = "/api/export/campaign-character-sheet/erste-figur?inline=1";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PDF drucken", () => {
  it("öffnet den Druckdialog des PDF-Frames und bietet die PDF-Ansicht an", () => {
    render(<PrintPdfButton pdfUrl={pdfUrl} />);
    const requestPrint = screen.getByRole("button", { name: "PDF drucken" });
    requestPrint.focus();
    fireEvent.click(requestPrint);

    const frame = screen.getByTitle("Charakterbogen zum Drucken");
    const pdfWindow = { focus: vi.fn(), print: vi.fn() };
    Object.defineProperties(frame, {
      contentDocument: { value: { contentType: "application/pdf" } },
      contentWindow: { value: pdfWindow },
    });
    expect(frame).toHaveAttribute("src", pdfUrl);
    expect(pdfWindow.print).not.toHaveBeenCalled();

    fireEvent.load(frame);

    expect(pdfWindow.focus).not.toHaveBeenCalled();
    expect(requestPrint).toHaveFocus();
    expect(pdfWindow.print).toHaveBeenCalledOnce();
    expect(frame).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "PDF öffnen" })).toHaveAttribute("href", pdfUrl);

    fireEvent.click(requestPrint);
    expect(screen.getByTitle("Charakterbogen zum Drucken")).not.toBe(frame);
  });

  it("überspringt den Druck bei einem Browser ohne PDF-Viewer", () => {
    vi.stubGlobal("navigator", { pdfViewerEnabled: false });
    render(<PrintPdfButton pdfUrl={pdfUrl} />);
    fireEvent.click(screen.getByRole("button", { name: "PDF drucken" }));

    expect(screen.queryByTitle("Charakterbogen zum Drucken")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "PDF öffnen" })).toHaveAttribute("href", pdfUrl);
    expect(screen.getByRole("status")).toHaveTextContent("Bitte öffne das PDF zum Drucken.");
  });

  it("druckt keine HTML-Anmeldung oder Fehlerseite im Frame", () => {
    render(<PrintPdfButton pdfUrl={pdfUrl} />);
    fireEvent.click(screen.getByRole("button", { name: "PDF drucken" }));
    const frame = screen.getByTitle("Charakterbogen zum Drucken");
    const print = vi.fn();
    Object.defineProperties(frame, {
      contentDocument: { value: { contentType: "text/html" } },
      contentWindow: { value: { print } },
    });

    fireEvent.load(frame);

    expect(print).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Bitte öffne das PDF zum Drucken.");
  });
});
