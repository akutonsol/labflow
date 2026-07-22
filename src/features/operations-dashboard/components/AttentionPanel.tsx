import * as React from "react";
import { cn } from "../../../lib/cn.js";

export interface AttentionPanelProps {
  /** Section title — an <h2> below the page <h1>. */
  title: string;
  /** Short context/meta line (e.g. "6 of 22 active items"). */
  context?: string;
  /** Optional right-aligned actions (e.g. a "View all" link). */
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Restrained panel wrapper for the dashboard's attention lists/tables. A plain
 * `<section>` (not a landmark) with a semantic heading, mirroring the chart
 * panel's treatment for visual consistency.
 */
export function AttentionPanel({
  title,
  context,
  actions,
  children,
  className,
}: AttentionPanelProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 text-fg shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-sm font-semibold text-fg">{title}</h2>
          {context ? <p className="text-xs text-fg-subtle">{context}</p> : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}
