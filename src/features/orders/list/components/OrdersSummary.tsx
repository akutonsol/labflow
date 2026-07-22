import type { OrderListSummary } from "../model/types.js";

export interface OrdersSummaryProps {
  summary: OrderListSummary;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="font-numeric text-sm font-semibold tabular-nums text-fg">
        {value}
      </span>
      <span className="text-xs text-fg-muted">{label}</span>
    </span>
  );
}

/**
 * A restrained one-line summary of the orders list — not a second dashboard
 * (no cards, no charts). Counts derive from the **full** model; when filters are
 * active it leads with "showing N of M" and keeps the total context.
 */
export function OrdersSummary({ summary }: OrdersSummaryProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-card border border-border bg-surface px-4 py-2.5">
      {summary.isFiltered ? (
        <span className="text-sm text-fg">
          <span className="font-numeric font-semibold tabular-nums">
            {summary.filtered}
          </span>{" "}
          <span className="text-fg-muted">of {summary.total} orders shown</span>
        </span>
      ) : (
        <Stat label="orders" value={summary.total} />
      )}
      <span aria-hidden="true" className="h-4 w-px bg-divider" />
      <Stat label="active" value={summary.active} />
      <Stat label="completed" value={summary.completed} />
      <Stat label="urgent / STAT" value={summary.urgentOrStat} />
    </div>
  );
}
