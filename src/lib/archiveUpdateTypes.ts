export type ArchiveUpdateCursor = {
  entryId: number;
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

export type ArchiveUpdateIssue = {
  message: string;
  entryTitle?: string;
  entryHref?: string;
  sourceLabel?: string;
  sourceHref?: string;
};

export type ArchiveUpdatePreview =
  | { result: "done" }
  | { result: "unchanged"; cursor: ArchiveUpdateCursor }
  | { result: "failed"; cursor: ArchiveUpdateCursor; issue: ArchiveUpdateIssue }
  | { result: "proposal"; cursor: ArchiveUpdateCursor; proposal: ArchiveUpdateProposal };
