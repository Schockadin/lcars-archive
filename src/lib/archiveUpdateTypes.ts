export type ArchiveUpdateCursor = {
  entryId: number;
  sourceType: "log" | "synopsis";
  sourceId: number;
};

export type ArchiveUpdateProposal = ArchiveUpdateCursor & {
  entryTitle: string;
  entryHref: string;
  sourceLabel: string;
  sourceHref: string;
  addition: string;
  token: string;
};

export type ArchiveUpdatePreview =
  | { result: "done" }
  | { result: "unchanged" | "failed"; cursor: ArchiveUpdateCursor }
  | { result: "proposal"; cursor: ArchiveUpdateCursor; proposal: ArchiveUpdateProposal };
