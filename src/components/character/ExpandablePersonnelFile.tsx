"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useOverlayDismiss } from "@/hooks/useOverlayDismiss";
import { ExpandIcon, XIcon } from "@/lib/icons";

export default function ExpandablePersonnelFile({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const closeExpanded = useCallback(() => setExpanded(false), []);
  useOverlayDismiss(closeExpanded, { active: expanded });

  const label = expanded ? "Vollbild verlassen" : "Bogen im Vollbild";
  return (
    <div className={expanded ? `${className} pf-page--expanded` : className}>
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="pf-expand-btn lcars-icon-btn"
        aria-label={label}
        title={label}
        aria-pressed={expanded}
      >
        {expanded ? <XIcon /> : <ExpandIcon />}
      </button>
      {children}
    </div>
  );
}
