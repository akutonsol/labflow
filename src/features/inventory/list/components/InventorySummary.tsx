import type { InventorySummary as InventorySummaryModel } from "../model/types.js";

export interface InventorySummaryProps {
  summary: InventorySummaryModel;
}

/**
 * A restrained one-line inventory summary — stored-status counts only, never a
 * dashboard. The six status counts map 1:1 to canonical `InventoryStatus` and sum
 * to the total; "need attention" (everything other than in-stock) is an
 * **overlapping** subset. No inventory value, low-stock percentage, reorder count,
 * days of supply, expiring-soon count, consumption rate, or stock-health score is
 * calculated.
 */
export function InventorySummary({ summary }: InventorySummaryProps) {
  const dot = (
    <span aria-hidden="true" className="text-fg-subtle">
      ·
    </span>
  );
  const stat = (n: number, label: string) => (
    <span>
      <span className="tabular-nums text-fg">{n}</span> {label}
    </span>
  );
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted">
      <span className="font-numeric tabular-nums text-fg">
        {summary.isFiltered
          ? `${summary.filtered} of ${summary.total} inventory items shown`
          : `${summary.total} inventory items`}
      </span>
      {dot}
      {stat(summary.inStock, "in stock")}
      {dot}
      {stat(summary.lowStock, "low stock")}
      {dot}
      {stat(summary.expiring, "expiring")}
      {dot}
      {stat(summary.expired, "expired")}
      {dot}
      {stat(summary.outOfStock, "out of stock")}
      {dot}
      {stat(summary.quarantined, "quarantined")}
      {dot}
      <span className="text-fg-muted">
        {stat(summary.attention, "need attention")}
        <span className="text-fg-subtle"> (overlaps status)</span>
      </span>
      {dot}
      {stat(summary.withLots, "with reagent lots")}
    </p>
  );
}
