import type { QcRunsSummary } from "../model/types.js";

export interface QualityControlRunsSummaryProps {
  summary: QcRunsSummary;
}

/**
 * A restrained one-line QC-runs summary — stored-status counts only, never a
 * dashboard. The six lifecycle counts map 1:1 to canonical `QualityControlStatus`
 * and sum to the total; "need attention" is an **overlapping** subset (stored
 * status ∈ warning/failed/under-review), labelled as such. No pass rate, failure
 * rate, compliance percentage, quality/trend score, turnaround, or readiness is
 * calculated.
 */
export function QualityControlRunsSummary({
  summary,
}: QualityControlRunsSummaryProps) {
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
          ? `${summary.filtered} of ${summary.total} QC runs shown`
          : `${summary.total} QC runs`}
      </span>
      {dot}
      {stat(summary.scheduled, "scheduled")}
      {dot}
      {stat(summary.inProgress, "in progress")}
      {dot}
      {stat(summary.passed, "passed")}
      {dot}
      {stat(summary.warning, "warning")}
      {dot}
      {stat(summary.failed, "failed")}
      {dot}
      {stat(summary.underReview, "under review")}
      {dot}
      <span className="text-fg-muted">
        {stat(summary.attention, "need attention")}
        <span className="text-fg-subtle"> (overlaps status)</span>
      </span>
    </p>
  );
}
