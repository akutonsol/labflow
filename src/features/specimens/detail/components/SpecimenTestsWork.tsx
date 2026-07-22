import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import type { SpecimenTestRow } from "../model/types.js";

export interface SpecimenTestsWorkProps {
  tests: readonly SpecimenTestRow[];
}

/**
 * Tests & work tab — a compact, responsive list of ordered tests and their
 * stored work/result **workflow status** only. It never shows result values,
 * units, reference ranges, or interpretation, and offers no verify/release/
 * rerun/equipment controls. A test with no work item or result shows an honest
 * "not started" / "no result recorded" state (never synthesized).
 */
export function SpecimenTestsWork({ tests }: SpecimenTestsWorkProps) {
  if (tests.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No ordered tests"
          description="This fictional specimen has no ordered tests."
        />
      </div>
    );

  return (
    <ul className="flex flex-col gap-3">
      {tests.map((t) => (
        <li
          key={t.orderedTestId}
          className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col">
              <span className="flex items-center gap-2">
                <EntityIdentifier value={t.code} size="sm" />
                <span className="font-medium text-fg">{t.name}</span>
              </span>
              <span className="text-xs text-fg-subtle">{t.departmentName}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <WorkflowStatusBadge
                workflow="workItem"
                status={t.orderedTestStatus}
              />
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                Work
              </dt>
              <dd className="min-w-0">
                {t.workItemStatus ? (
                  <WorkflowStatusBadge
                    workflow="workItem"
                    status={t.workItemStatus}
                  />
                ) : (
                  <span className="text-fg-subtle">Not started</span>
                )}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                Result
              </dt>
              <dd className="min-w-0">
                {t.hasResult && t.resultStatus ? (
                  <WorkflowStatusBadge
                    workflow="result"
                    status={t.resultStatus}
                  />
                ) : (
                  <span className="text-fg-subtle">No result recorded</span>
                )}
              </dd>
            </div>
            {t.equipmentName ? (
              <div className="flex items-center gap-2">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Equipment
                </dt>
                <dd className="min-w-0 text-fg">{t.equipmentName}</dd>
              </div>
            ) : null}
            {t.operationalException ? (
              <div className="flex items-center gap-2">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Exception
                </dt>
                <dd className="min-w-0 text-warning">
                  {t.operationalException}
                </dd>
              </div>
            ) : null}
            {t.startedAt ? (
              <div className="flex items-center gap-2">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Started
                </dt>
                <dd className="min-w-0">
                  <DateTimeText value={t.startedAt} mode="datetime" size="sm" />
                </dd>
              </div>
            ) : null}
            {t.completedAt ? (
              <div className="flex items-center gap-2">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Completed
                </dt>
                <dd className="min-w-0">
                  <DateTimeText
                    value={t.completedAt}
                    mode="datetime"
                    size="sm"
                  />
                </dd>
              </div>
            ) : null}
          </dl>
        </li>
      ))}
    </ul>
  );
}
