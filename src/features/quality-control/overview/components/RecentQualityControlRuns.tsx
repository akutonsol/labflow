import { Link } from "react-router-dom";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import type { QcRunRow } from "../model/types.js";

const LINK =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface RecentQualityControlRunsProps {
  runs: readonly QcRunRow[];
  isFiltered: boolean;
  onClearFilters: () => void;
}

/**
 * A compact, semantic table of QC runs (newest first). Stored fields only: run id,
 * test, control lot, equipment, department, stored measurement + unit (when
 * present), stored status, stored timestamp. The run id is a descriptive Link to
 * the QC Run Detail route; rows themselves are **not** clickable and there is no
 * action menu. The whole dataset is small, so pagination is intentionally omitted.
 */
export function RecentQualityControlRuns({
  runs,
  isFiltered,
  onClearFilters,
}: RecentQualityControlRunsProps) {
  if (runs.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title={
            isFiltered
              ? "No quality-control runs match these filters"
              : "No quality-control runs available"
          }
          description={
            isFiltered
              ? "Try adjusting or clearing the filters to see more runs."
              : "There are no demonstration quality-control runs to display."
          }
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
    <div className="overflow-x-auto rounded-card border border-border bg-surface">
      <table className="w-full min-w-[46rem] border-collapse text-sm">
        <caption className="px-5 pt-4 text-left text-sm font-semibold text-fg">
          Recent QC runs
        </caption>
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-fg-subtle">
            <th scope="col" className="px-5 py-2 font-medium">
              QC run
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Control lot
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Equipment
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Department
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Measurement
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Status
            </th>
            <th scope="col" className="px-5 py-2 font-medium">
              Run time
            </th>
          </tr>
        </thead>
        <tbody>
          {runs.map((r) => (
            <tr key={r.runId} className="border-b border-divider align-top">
              <th scope="row" className="px-5 py-2.5 text-left font-normal">
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-2">
                    {r.testCode ? (
                      <EntityIdentifier value={r.testCode} size="sm" />
                    ) : null}
                    <span className="text-fg">{r.testName ?? "QC run"}</span>
                  </span>
                  <Link
                    to={`/quality-control/runs/${r.runId}`}
                    className={`${LINK} w-fit text-fg`}
                    aria-label={`View QC run ${r.runId} detail`}
                  >
                    <EntityIdentifier value={r.runId} size="sm" />
                  </Link>
                </span>
              </th>
              <td className="px-3 py-2.5">
                <span className="flex min-w-0 flex-col">
                  <span className="text-fg">{r.lotNumber}</span>
                  <span className="text-xs text-fg-subtle">{r.lotName}</span>
                </span>
              </td>
              <td className="px-3 py-2.5 text-fg">{r.equipmentName}</td>
              <td className="px-3 py-2.5 text-fg">{r.departmentName}</td>
              <td className="px-3 py-2.5">
                {r.observedValue !== null ? (
                  <span className="flex min-w-0 flex-col">
                    <span className="font-numeric tabular-nums text-fg">
                      {r.observedValue}
                      {r.unit ? (
                        <span className="text-fg-subtle"> {r.unit}</span>
                      ) : null}
                    </span>
                    <span className="text-xs text-fg-subtle">
                      Target {r.targetDisplay}
                    </span>
                  </span>
                ) : (
                  <span className="text-fg-subtle">Not recorded</span>
                )}
              </td>
              <td className="px-3 py-2.5">
                <WorkflowStatusBadge
                  workflow="qualityControl"
                  status={r.status}
                />
              </td>
              <td className="px-5 py-2.5 text-fg-subtle">
                <DateTimeText value={r.timestamp} mode="datetime" size="sm" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
