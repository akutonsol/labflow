import type { QcSummary } from "../model/index.js";

export interface QualityControlSummaryProps {
  summary: QcSummary;
}

/**
 * A restrained one-line QC summary — stored-status counts only, never a dashboard.
 * The six lifecycle counts map 1:1 to canonical `QualityControlStatus` and sum to
 * the total; "needs attention" (warning + failed + under-review) is an
 * **overlapping** subset. No pass rate, failure percentage, compliance/quality
 * score, or testing-readiness is calculated.
 */
export function QualityControlSummary({ summary }: QualityControlSummaryProps) {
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
      {dot}
      {stat(summary.controlLotsRepresented, "control lots")}
    </p>
  );
}
