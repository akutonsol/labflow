import type { ResultsSummary as ResultsSummaryModel } from "../model/index.js";

export interface ResultsSummaryProps {
  summary: ResultsSummaryModel;
}

/**
 * A restrained one-line results summary — stored-field counts only, never a
 * dashboard. The six lifecycle counts map 1:1 to canonical `ResultStatus` and sum
 * to the total; "flagged" and "critical" are **overlapping** stored-interpretation
 * subsets (critical ⊂ flagged), labelled as context. No positivity rate,
 * abnormality trend, turnaround, or verification-compliance is calculated.
 */
export function ResultsSummary({ summary }: ResultsSummaryProps) {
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
          ? `${summary.filtered} of ${summary.total} results shown`
          : `${summary.total} results`}
      </span>
      {dot}
      {stat(summary.pending, "pending")}
      {dot}
      {stat(summary.preliminary, "preliminary")}
      {dot}
      {stat(summary.awaitingReview, "awaiting review")}
      {dot}
      {stat(summary.verified, "verified")}
      {dot}
      {stat(summary.released, "released")}
      {dot}
      {stat(summary.amended, "amended")}
      {dot}
      <span className="text-fg-muted">
        {stat(summary.flagged, "flagged")}
        <span className="text-fg-subtle">
          {" "}
          (incl. {summary.critical} critical)
        </span>
      </span>
    </p>
  );
}
