import { Link } from "react-router-dom";
import { DataTable, EmptyState } from "../../../components/data/index.js";
import { AttentionPanel } from "./AttentionPanel.js";
import { priorityWorkQueueColumns } from "../columns/priorityWorkQueueColumns.js";
import type { AttentionList, PriorityQueueRow } from "../model/types.js";

const LINK_CLASS =
  "rounded-sm text-xs font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface PriorityWorkQueueProps {
  list: AttentionList<PriorityQueueRow>;
  /** Total active work items, for the "N of M" context. */
  activeTotal: number;
}

/**
 * The dashboard priority work queue — the six most urgent active work items,
 * in the model's order (sorting disabled; the model already ranks them).
 * Pagination is off; the table's horizontal scroll stays inside the panel.
 */
export function PriorityWorkQueue({
  list,
  activeTotal,
}: PriorityWorkQueueProps) {
  return (
    <AttentionPanel
      title="Priority work queue"
      context={`${list.items.length} of ${activeTotal} active items`}
      actions={
        <Link to="/work-queues" className={LINK_CLASS}>
          View all
        </Link>
      }
    >
      <DataTable
        data={[...list.items]}
        columns={priorityWorkQueueColumns}
        getRowId={(row) => row.workItemId}
        caption="Priority work queue — the most urgent active work items"
        enableSorting={false}
        enablePagination={false}
        density="compact"
        isFiltered={false}
        emptyState={
          <EmptyState
            title={list.emptyLabel}
            description="Nothing is waiting in the priority queue."
            variant="compact"
          />
        }
      />
    </AttentionPanel>
  );
}
