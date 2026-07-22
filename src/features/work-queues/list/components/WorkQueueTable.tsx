import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import { workQueueColumns } from "../columns/workQueueColumns.js";
import type { WorkQueueRow } from "../model/types.js";

export interface WorkQueueTableProps {
  rows: readonly WorkQueueRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
}

/**
 * The work-queue table. Composes the shared DataTable with work-queue columns
 * and both empty states. Rows are not clickable; the only per-row links are the
 * accession → specimen detail and the order number → order detail. There are no
 * workflow/mutation controls, row menus, or batch selection.
 * Sorting/pagination/column-visibility are on; horizontal scroll stays inside
 * the table region.
 */
export function WorkQueueTable({
  rows,
  isFiltered,
  resetSignal,
  onClearFilters,
}: WorkQueueTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={workQueueColumns}
      getRowId={(row) => row.workItemId}
      caption="Work queue"
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableColumnVisibility
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState
          title="No work items available"
          description="There are no demonstration work items to display."
        />
      }
      filteredEmptyState={
        <EmptyState
          title="No work items match these filters"
          description="Try adjusting or clearing the filters to see more of the queue."
          primaryAction={
            <Button variant="secondary" size="sm" onClick={onClearFilters}>
              Clear filters
            </Button>
          }
        />
      }
    />
  );
}
