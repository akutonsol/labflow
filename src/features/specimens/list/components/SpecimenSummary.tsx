import type { SpecimenListSummary } from "../model/types.js";

export interface SpecimenSummaryProps {
  summary: SpecimenListSummary;
}

/**
 * A restrained one-line specimen summary — stored-status counts only, never a
 * dashboard. When filters are active it leads with how many specimens are shown
 * and keeps the overall operational context. No safety/performance calculation.
 */
export function SpecimenSummary({ summary }: SpecimenSummaryProps) {
  const dot = (
    <span aria-hidden="true" className="text-fg-subtle">
      ·
    </span>
  );
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted">
      <span className="font-numeric tabular-nums text-fg">
        {summary.isFiltered
          ? `${summary.filtered} of ${summary.total} specimens shown`
          : `${summary.total} specimens`}
      </span>
      {dot}
      <span>
        <span className="tabular-nums text-fg">{summary.pendingReceipt}</span>{" "}
        pending receipt
      </span>
      {dot}
      <span>
        <span className="tabular-nums text-fg">
          {summary.pendingAccessioning}
        </span>{" "}
        pending accessioning
      </span>
      {dot}
      <span>
        <span className="tabular-nums text-fg">{summary.inProcessing}</span> in
        processing
      </span>
      {dot}
      <span>
        <span className="tabular-nums text-fg">{summary.rejected}</span>{" "}
        rejected
      </span>
      {dot}
      <span>
        <span className="tabular-nums text-fg">{summary.completed}</span>{" "}
        completed
      </span>
    </p>
  );
}
