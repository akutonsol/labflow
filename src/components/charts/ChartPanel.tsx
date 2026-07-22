import * as React from "react";
import { cn } from "../../lib/cn.js";

export interface ChartPanelProps {
  /** Panel title — a section heading below the page <h1> (defaults to <h2>). */
  title: string;
  /** Heading level for correct document outline. Defaults to 2. */
  headingLevel?: 2 | 3;
  /** Short context/meta line under the title (e.g. "Received today"). */
  context?: string;
  /** Optional longer description. */
  description?: string;
  /** Optional right-aligned actions (e.g. a "View all" link). */
  actions?: React.ReactNode;
  /** The chart (typically a Recharts ResponsiveContainer). */
  children: React.ReactNode;
  /** Visible text legend, rendered under the chart. */
  legend?: React.ReactNode;
  /** Screen-reader summary (an AccessibleChartSummary) — always rendered. */
  summary: React.ReactNode;
  /** Minimum chart-area height in px so it never renders at zero height. */
  minChartHeight?: number;
  /** When true, `emptyState` replaces the chart area. */
  empty?: boolean;
  emptyState?: React.ReactNode;
  className?: string;
}

/**
 * Generic chart panel: a restrained card with a semantic heading, optional
 * context/description/actions, a fixed-min-height chart area, a visible legend,
 * and an always-present accessible summary. It makes no chart-library
 * assumptions in its header API and paints no colors of its own.
 */
export function ChartPanel({
  title,
  headingLevel = 2,
  context,
  description,
  actions,
  children,
  legend,
  summary,
  minChartHeight = 260,
  empty = false,
  emptyState,
  className,
}: ChartPanelProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 text-fg shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <Heading className="text-sm font-semibold text-fg">{title}</Heading>
          {context ? <p className="text-xs text-fg-subtle">{context}</p> : null}
          {description ? (
            <p className="text-sm text-fg-muted">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {summary}

      <div
        className="min-w-0"
        style={{ minHeight: `${minChartHeight}px` }}
        aria-hidden="true"
      >
        {empty ? emptyState : children}
      </div>

      {legend}
    </section>
  );
}
