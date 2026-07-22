import type { DepartmentQueueSummary as SummaryModel } from "../model/types.js";

export interface DepartmentQueueSummaryProps {
  summary: SummaryModel;
}

/**
 * A restrained one-line department summary — stored-status counts only, never a
 * dashboard. The four lifecycle buckets sum to the total; "with exception" is an
 * **overlapping** subset. When filters are active it leads with how many items
 * are shown. No percentage/performance/lateness/capacity/staffing calculation.
 */
export function DepartmentQueueSummary({
  summary,
}: DepartmentQueueSummaryProps) {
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
          ? `${summary.filtered} of ${summary.total} department work items shown`
          : `${summary.total} work items`}
      </span>
      {dot}
      {stat(summary.activeWork, "active")}
      {dot}
      {stat(summary.awaitingReview, "awaiting review")}
      {dot}
      {stat(summary.blocked, "blocked")}
      {dot}
      {stat(summary.completed, "completed")}
      {dot}
      {stat(summary.exception, "with exception")}
    </p>
  );
}
