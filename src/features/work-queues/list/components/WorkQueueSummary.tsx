import type { WorkQueueSummary as WorkQueueSummaryModel } from "../model/types.js";

export interface WorkQueueSummaryProps {
  summary: WorkQueueSummaryModel;
}

/**
 * A restrained one-line work-queue summary — stored-status counts only, never a
 * dashboard. When filters are active it leads with how many work items are shown
 * and keeps the overall context. No SLA/turnaround/urgency calculation.
 */
export function WorkQueueSummary({ summary }: WorkQueueSummaryProps) {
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
          ? `${summary.filtered} of ${summary.total} work items shown`
          : `${summary.total} work items`}
      </span>
      {dot}
      {stat(summary.queued, "queued")}
      {dot}
      {stat(summary.inProgress, "in progress")}
      {dot}
      {stat(summary.completed, "completed")}
      {dot}
      {stat(summary.exception, "with exception")}
    </p>
  );
}
