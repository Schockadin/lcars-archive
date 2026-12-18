import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ArchiveUpdateProposal } from "@/lib/archiveUpdateTypes";
import ArchiveUpdatePanel from "./ArchiveUpdatePanel";
import { approveArchiveUpdateAction, previewArchiveUpdateAction } from "./archiveUpdateActions";

vi.mock("./archiveUpdateActions", () => ({
  approveArchiveUpdateAction: vi.fn(),
  previewArchiveUpdateAction: vi.fn(),
}));

const first: ArchiveUpdateProposal = {
  entryId: 7, entryTitle: "Station Alpha", entryHref: "/archive/station",
  sourceId: 2, sourceType: "log",
  sourceLabel: "Mission Zwei · Logbuch", sourceHref: "/chronologie/mission/zwei/log",
  addition: "Die Station wurde repariert.", token: "first",
};
const second: ArchiveUpdateProposal = {
  ...first, sourceId: 3, addition: "Das Dock wurde erweitert.", token: "second",
};

function renderPanel() {
  render(<ArchiveUpdatePanel configured missions={[{ id: 1, title: "Eins" }, { id: 2, title: "Zwei" }]} />);
  const button = screen.getByRole("button", { name: "Vorschau erstellen" });
  expect(button).toBeDisabled();
  fireEvent.click(screen.getByRole("checkbox", { name: "Zwei" }));
  fireEvent.click(button);
}

describe("ArchiveUpdatePanel", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("previews the entry, source and text, then submits only selected suggestions", async () => {
    vi.mocked(previewArchiveUpdateAction)
      .mockResolvedValueOnce({ preview: { result: "proposal", cursor: first, proposal: first } })
      .mockResolvedValueOnce({ preview: { result: "proposal", cursor: second, proposal: second } })
      .mockResolvedValueOnce({ preview: { result: "done" } });
    vi.mocked(approveArchiveUpdateAction).mockResolvedValue("updated");
    renderPanel();

    await screen.findByText(/Vorschau fertig/);
    expect(previewArchiveUpdateAction).toHaveBeenNthCalledWith(1, [2], null);
    expect(previewArchiveUpdateAction).toHaveBeenNthCalledWith(2, [2], first);
    expect(screen.getByRole("link", { name: "Station Alpha" })).toHaveAttribute("href", first.entryHref);
    expect(screen.getAllByRole("link", { name: /Mission Zwei/ })[0]).toHaveAttribute("href", first.sourceHref);
    expect(screen.getByText(first.addition)).toBeVisible();
    expect(approveArchiveUpdateAction).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("checkbox", { name: second.addition }));
    fireEvent.click(screen.getByRole("button", { name: "1 Ergänzung bestätigen und speichern" }));
    await screen.findByText("1 Ergänzung gespeichert.");
    expect(approveArchiveUpdateAction).toHaveBeenCalledExactlyOnceWith(["first"]);
  });

  it("keeps an interrupted preview reviewable and can discard it without saving", async () => {
    vi.mocked(previewArchiveUpdateAction)
      .mockResolvedValueOnce({ preview: { result: "proposal", cursor: first, proposal: first } })
      .mockResolvedValueOnce({ error: "OpenAI hat das Nutzungslimit erreicht (HTTP 429)." });
    renderPanel();
    expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 429");
    expect(screen.getByRole("status")).toHaveTextContent("Vorschau unterbrochen: 1 geprüft · 1 Vorschläge · 0 Fehler");
    fireEvent.click(screen.getByRole("button", { name: "Vorschau verwerfen" }));
    expect(screen.queryByText(first.addition)).not.toBeInTheDocument();
    expect(approveArchiveUpdateAction).not.toHaveBeenCalled();
  });
});
