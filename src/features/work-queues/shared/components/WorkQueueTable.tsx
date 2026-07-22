import type { VisibilityState } from "@tanstack/react-table";
import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import { workQueueColumns } from "./workQueueColumns.js";
import type { WorkQueueRow } from "../model/types.js";

export interface WorkQueueTableProps {
  rows: readonly WorkQueueRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
  /** Accessible caption. Defaults to "Work queue" (the unified queue). */
  caption?: string;
  /** Initial column visibility (e.g. hide Department on a department route). */
  initialColumnVisibility?: VisibilityState;
  /** Source-empty copy (distinct from filtered-empty). */
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * The reusable work-queue table (shared by the unified queue and the department
 * queue). Composes the shared DataTable with the shared work-queue columns and
 * both empty states. Rows are not clickable; the only per-row links are the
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
  caption = "Work queue",
  initialColumnVisibility,
  emptyTitle = "No work items available",
  emptyDescription = "There are no demonstration work items to display.",
}: WorkQueueTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={workQueueColumns}
      getRowId={(row) => row.workItemId}
      caption={caption}
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableColumnVisibility
      initialColumnVisibility={initialColumnVisibility}
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState title={emptyTitle} description={emptyDescription} />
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
