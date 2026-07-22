import { Link } from "react-router-dom";
import { Lock, SquarePen } from "lucide-react";
import { DescriptionList } from "../../../../components/ui/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import type { WorkItemResultContext as ResultContext } from "../model/types.js";

const NOT_RECORDED = <span className="text-fg-subtle">Not recorded</span>;
const WORKBENCH_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface WorkItemResultContextProps {
  result: ResultContext | null;
  /** Work-item id, for the navigation-only link to the Result Entry Workbench. */
  workItemId: string;
}

/**
 * Result context tab — intentionally demonstrates result **workflow** status and
 * workflow timestamps while **withholding the result payload**. It never shows a
 * value, unit, reference range, interpretation, verifier identity, or report
 * preview, and offers no verify/release/amend controls. When no result is stored,
 * a plain empty state is shown (never a placeholder value). A single
 * **navigation-only** link opens the separate Result Entry Workbench — this tab
 * itself exposes no mutation action.
 */
export function WorkItemResultContext({
  result,
  workItemId,
}: WorkItemResultContextProps) {
  const time = (v: string | null) =>
    v ? <DateTimeText value={v} mode="datetime" size="sm" /> : NOT_RECORDED;

  const workbenchLink = (label: string) => (
    <Link to={`/results/items/${workItemId}`} className={WORKBENCH_LINK}>
      <SquarePen className="size-4" aria-hidden="true" />
      {label}
    </Link>
  );

  if (!result)
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-card border border-border bg-surface">
          <EmptyState
            title="No result recorded"
            description="No result is recorded for this fictional work item."
          />
        </div>
        {workbenchLink("Open result-entry demonstration")}
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-fg">
          Result workflow context
        </h2>
        <DescriptionList
          columns={2}
          items={[
            { term: "Result id", children: result.resultId },
            {
              term: "Workflow status",
              children: (
                <WorkflowStatusBadge workflow="result" status={result.status} />
              ),
            },
            { term: "Entered", children: time(result.enteredAt) },
            { term: "Verified", children: time(result.verifiedAt) },
            { term: "Released", children: time(result.releasedAt) },
          ]}
        />
      </section>

      <div className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-5 sm:p-6">
        <Lock
          className="mt-0.5 size-4 shrink-0 text-fg-subtle"
          aria-hidden="true"
        />
        <p className="text-sm text-fg-muted">
          Result values and clinical interpretation are intentionally reserved
          for the dedicated Results module.
        </p>
      </div>

      {workbenchLink("Open result workbench")}
    </div>
  );
}
