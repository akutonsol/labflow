import { Check } from "lucide-react";
import { Button } from "../../../../components/ui/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import { cn } from "../../../../lib/cn.js";
import type { InventoryItemRow } from "../model/types.js";

export interface InventoryItemBrowserProps {
  items: readonly InventoryItemRow[];
  selectedId: string | null;
  onSelect: (itemId: string) => void;
  /** No items exist in the model at all. */
  isSourceEmpty: boolean;
  /** Filters are active (distinguishes filtered-empty from source-empty). */
  isFiltered: boolean;
  onClearFilters: () => void;
}

function BrowserItem({
  item,
  selected,
  onSelect,
}: {
  item: InventoryItemRow;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        aria-label={`Select ${item.name}, ${item.code}, ${item.categoryLabel}, status ${item.statusLabel}`}
        onClick={() => onSelect(item.itemId)}
        className={cn(
          "flex w-full flex-col gap-1.5 rounded-control border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          selected
            ? "border-brand bg-brand-subtle"
            : "border-border bg-surface hover:bg-hover",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 truncate text-sm font-medium text-fg">
            {item.name}
          </span>
          {selected ? (
            <span className="flex shrink-0 items-center gap-0.5 text-xs font-medium text-brand-text">
              <Check className="size-3.5" aria-hidden="true" />
              Selected
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <EntityIdentifier value={item.code} size="sm" />
          <span className="text-xs text-fg-subtle">{item.categoryLabel}</span>
          <WorkflowStatusBadge workflow="inventory" status={item.status} />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-fg-subtle">
          <span className="font-numeric tabular-nums text-fg">
            {item.quantityOnHand}
            <span className="text-fg-subtle"> {item.unitOfMeasure}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {item.lotCount} lot{item.lotCount === 1 ? "" : "s"}
          </span>
          <span aria-hidden="true">·</span>
          <span>{item.departmentName ?? "Central stock"}</span>
        </div>
      </button>
    </li>
  );
}

/**
 * The reagents & supplies browser — a compact list of selectable inventory items.
 * Each item is a real button with a descriptive accessible name; the selected item
 * is marked with `aria-current` plus a visible "Selected" marker (never color
 * alone). The order is a display ordering (attention-first), not a purchasing
 * priority; no calculated urgency is shown.
 */
export function InventoryItemBrowser({
  items,
  selectedId,
  onSelect,
  isSourceEmpty,
  isFiltered,
  onClearFilters,
}: InventoryItemBrowserProps) {
  if (isSourceEmpty)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No reagents or supplies available"
          description="There are no demonstration inventory items to display."
        />
      </div>
    );

  if (items.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No reagents or supplies match these filters"
          description="Try adjusting or clearing the filters to see more items."
          primaryAction={
            isFiltered ? (
              <Button variant="secondary" size="sm" onClick={onClearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      </div>
    );

  return (
    <section aria-label="Reagents and supplies">
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <BrowserItem
            key={item.itemId}
            item={item}
            selected={item.itemId === selectedId}
            onSelect={onSelect}
          />
        ))}
      </ul>
    </section>
  );
}
