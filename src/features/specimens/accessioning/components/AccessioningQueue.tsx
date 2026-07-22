import { Check } from "lucide-react";
import { Button } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  PriorityBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import { cn } from "../../../../lib/cn.js";
import {
  ACCESSIONING_QUEUE_VALUES,
  QUEUE_GROUP_LABELS,
  type AccessioningQueueGroup,
  type AccessioningRow,
} from "../model/index.js";

export interface AccessioningQueueProps {
  rows: readonly AccessioningRow[];
  selectedId: string | null;
  onSelect: (specimenId: string) => void;
  /** No queue rows exist in the model at all. */
  isSourceEmpty: boolean;
  /** Filters are active (distinguishes filtered-empty from source-empty). */
  isFiltered: boolean;
  onClearFilters: () => void;
}

function QueueItem({
  row,
  selected,
  onSelect,
}: {
  row: AccessioningRow;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        aria-label={`Select specimen ${row.accessionNumber}, ${row.specimenTypeLabel}, order ${row.orderNumber}`}
        onClick={() => onSelect(row.specimenId)}
        className={cn(
          "flex w-full flex-col gap-1.5 rounded-control border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          selected
            ? "border-brand bg-brand-subtle"
            : "border-border bg-surface hover:bg-hover",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <EntityIdentifier value={row.accessionNumber} size="sm" />
          <div className="flex items-center gap-1.5">
            <PriorityBadge priority={row.priority} />
            {selected ? (
              <span className="flex items-center gap-0.5 text-xs font-medium text-brand-text">
                <Check className="size-3.5" aria-hidden="true" />
                Selected
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm text-fg">
            {row.specimenTypeLabel} · {row.patientDisplayName}
          </span>
          <span className="truncate text-xs text-fg-subtle">
            {row.orderNumber} · {row.departmentName}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <WorkflowStatusBadge workflow="specimen" status={row.status} />
          {row.receivedAt ? (
            <span className="text-xs text-fg-subtle">
              Received{" "}
              <DateTimeText value={row.receivedAt} mode="datetime" size="sm" />
            </span>
          ) : row.collectedAt ? (
            <span className="text-xs text-fg-subtle">
              Collected{" "}
              <DateTimeText value={row.collectedAt} mode="datetime" size="sm" />
            </span>
          ) : null}
        </div>
      </button>
    </li>
  );
}

/**
 * The accessioning queue — a compact, grouped list of selectable specimens.
 * Each item is a real button with a descriptive accessible name; the selected
 * item is marked with `aria-current` plus a visible "Selected" marker (never
 * color alone). Grouped Ready → Incoming → Other active.
 */
export function AccessioningQueue({
  rows,
  selectedId,
  onSelect,
  isSourceEmpty,
  isFiltered,
  onClearFilters,
}: AccessioningQueueProps) {
  if (isSourceEmpty)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No specimens available"
          description="There are no demonstration specimens in the accessioning queue."
        />
      </div>
    );

  if (rows.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No specimens match these filters"
          description="Try adjusting or clearing the filters to see more of the queue."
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

  const groups = ACCESSIONING_QUEUE_VALUES.map((group) => ({
    group,
    items: rows.filter((r) => r.queueGroup === group),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-4">
      {groups.map(({ group, items }) => (
        <section key={group} aria-label={QUEUE_GROUP_LABELS[group]}>
          <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            {QUEUE_GROUP_LABELS[group as AccessioningQueueGroup]}
            <span className="rounded-pill bg-surface-sunken px-1.5 font-numeric tabular-nums text-fg-muted">
              {items.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-2">
            {items.map((row) => (
              <QueueItem
                key={row.specimenId}
                row={row}
                selected={row.specimenId === selectedId}
                onSelect={onSelect}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
