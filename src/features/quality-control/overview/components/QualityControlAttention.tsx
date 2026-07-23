import { Link } from "react-router-dom";
import { TriangleAlert } from "lucide-react";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import type { QcRunRow } from "../model/types.js";

const LINK =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface QualityControlAttentionProps {
  runs: readonly QcRunRow[];
}

/**
 * QC runs that need visual attention — membership is by **stored status only**
 * (warning / failed / under-review), never derived from a value, target, limit,
 * equipment state, lot expiry, or elapsed time. It is a restrained review list
 * (no Resolve/Approve/Reject/Rerun/Acknowledge/Disable controls, no timers, no
 * escalation levels). An honest empty state shows when nothing needs attention.
 */
export function QualityControlAttention({
  runs,
}: QualityControlAttentionProps) {
  const attention = runs.filter((r) => r.isAttention);

  return (
    <section
      aria-label="QC runs needing attention"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6"
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
        <TriangleAlert className="size-4 text-warning" aria-hidden="true" />
        Needs attention
        <span className="rounded-pill bg-surface-sunken px-1.5 font-numeric tabular-nums text-fg-muted">
          {attention.length}
        </span>
      </h2>

      {attention.length === 0 ? (
        <EmptyState
          variant="compact"
          title="No QC runs need attention"
          description="No fictional QC run carries a stored warning, failed, or under-review status."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {attention.map((r) => (
            <li
              key={r.runId}
              className="flex flex-col gap-1.5 rounded-control border border-border bg-surface-raised p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  {r.testCode ? (
                    <EntityIdentifier value={r.testCode} size="sm" />
                  ) : null}
                  <span className="truncate text-sm text-fg">
                    {r.testName ?? "Quality-control run"}
                  </span>
                </span>
                <WorkflowStatusBadge
                  workflow="qualityControl"
                  status={r.status}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-fg-subtle">
                <Link
                  to={`/quality-control/runs/${r.runId}`}
                  className={`${LINK} text-fg`}
                  aria-label={`View QC run ${r.runId} detail`}
                >
                  <EntityIdentifier value={r.runId} size="sm" />
                </Link>
                <span aria-hidden="true">·</span>
                <span>
                  {r.lotNumber} · {r.equipmentName} · {r.departmentName}
                </span>
                <span aria-hidden="true">·</span>
                <DateTimeText value={r.timestamp} mode="datetime" size="sm" />
              </div>
              {r.warningText ? (
                <p className="text-xs text-fg-muted">{r.warningText}</p>
              ) : null}
              {r.reviewedAt ? (
                <p className="text-xs text-fg-subtle">
                  Reviewed{" "}
                  <DateTimeText
                    value={r.reviewedAt}
                    mode="datetime"
                    size="sm"
                  />
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
