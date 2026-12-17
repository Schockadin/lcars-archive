import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ArchiveUpdatePanel from "./ArchiveUpdatePanel";
import { archiveUpdateStepAction } from "./archiveUpdateActions";

vi.mock("./archiveUpdateActions", () => ({ archiveUpdateStepAction: vi.fn() }));

describe("ArchiveUpdatePanel", () => {
  it("requires mission selection and processes only selected missions", async () => {
    vi.mocked(archiveUpdateStepAction)
      .mockResolvedValueOnce({ result: "updated" })
      .mockResolvedValueOnce({ result: "done" });
    render(<ArchiveUpdatePanel configured missions={[{ id: 1, title: "Eins" }, { id: 2, title: "Zwei" }]} />);
    const button = screen.getByRole("button", { name: "Datenbank aktualisieren" });
    expect(button).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Zwei" }));
    expect(button).toBeEnabled();
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Fertig: 1"));
    expect(archiveUpdateStepAction).toHaveBeenCalledTimes(2);
    expect(archiveUpdateStepAction).toHaveBeenNthCalledWith(1, [2]);
  });
});
