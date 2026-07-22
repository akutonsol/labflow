import { Check } from "lucide-react";
import { Button } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  PriorityBadge,
  ResultInterpretationBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
  LaboratoryValue,
} from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import { cn } from "../../../../lib/cn.js";
import type { CriticalResultRow } from "../model/types.js";

export interface CriticalResultsQueueProps {
  rows: readonly CriticalResultRow[];
  selectedId: string | null;
  onSelect: (resultId: string) => void;
  /** No critical rows exist in the model at all. */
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
  row: CriticalResultRow;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const stamp = row.releasedAt ?? row.verifiedAt ?? row.enteredAt;
  const stampLabel = row.releasedAt
    ? "Released"
    : row.verifiedAt
      ? "Verified"
      : "Entered";
  return (
    <li>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        aria-label={`Select ${row.interpretationLabel} result ${row.resultId}, ${row.testCode} ${row.testName}, accession ${row.accessionNumber}`}
        onClick={() => onSelect(row.resultId)}
        className={cn(
          "flex w-full flex-col gap-1.5 rounded-control border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          selected
            ? "border-brand bg-brand-subtle"
            : "border-border bg-surface hover:bg-hover",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            <EntityIdentifier value={row.testCode} size="sm" />
            <span className="truncate text-sm text-fg">{row.testName}</span>
          </span>
          {selected ? (
            <span className="flex shrink-0 items-center gap-0.5 text-xs font-medium text-brand-text">
              <Check className="size-3.5" aria-hidden="true" />
              Selected
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <LaboratoryValue
            value={row.value}
            unit={row.valueUnit ?? undefined}
            size="sm"
          />
          <ResultInterpretationBadge interpretation={row.interpretation} />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <WorkflowStatusBadge workflow="result" status={row.status} />
          <PriorityBadge priority={row.priority} />
          <EntityIdentifier value={row.resultId} size="sm" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-xs text-fg-subtle">
            {row.accessionNumber} · {row.patientDisplayName}
          </span>
          {stamp ? (
            <span className="text-xs text-fg-subtle">
              {stampLabel}{" "}
              <DateTimeText value={stamp} mode="datetime" size="sm" />
            </span>
          ) : null}
        </div>
      </button>
    </li>
  );
}

/**
 * The critical-results queue — a compact list of selectable critical records.
 * Each item is a real button with a descriptive accessible name; the selected
 * item is marked with `aria-current` plus a visible "Selected" marker (never
 * color alone). This is a restrained list, not an emergency alert board.
 */
export function CriticalResultsQueue({
  rows,
  selectedId,
  onSelect,
  isSourceEmpty,
  isFiltered,
  onClearFilters,
}: CriticalResultsQueueProps) {
  if (isSourceEmpty)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No critical results"
          description="No fictional results carry a stored critical-low or critical-high interpretation."
        />
      </div>
    );

  if (rows.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No critical results match these filters"
          description="Try adjusting or clearing the filters to see more records."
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
    <section aria-label="Critical results">
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <QueueItem
            key={row.resultId}
            row={row}
            selected={row.resultId === selectedId}
            onSelect={onSelect}
          />
        ))}
      </ul>
    </section>
  );
}
