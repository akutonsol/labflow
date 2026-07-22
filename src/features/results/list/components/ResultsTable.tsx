import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  resultColumns,
  RESULT_COLUMNS_INITIAL_VISIBILITY,
} from "../columns/resultColumns.js";
import type { ResultRow } from "../model/types.js";

export interface ResultsTableProps {
  rows: readonly ResultRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
}

/**
 * The Results Registry table. Composes the shared DataTable with the result
 * columns and both empty states. Result / Value / Interpretation / Workflow status
 * are pinned (non-hideable); Patient / Department / Work item start hidden and are
 * available through column visibility. Rows are not clickable; the only per-row
 * links are the accession → specimen detail, order number → order detail, and work
 * item → work-item detail. There are no workflow/mutation controls, row menus,
 * checkboxes, or batch selection. Horizontal scroll stays inside the table region.
 */
export function ResultsTable({
  rows,
  isFiltered,
  resetSignal,
  onClearFilters,
}: ResultsTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={resultColumns}
      getRowId={(row) => row.resultId}
      caption="Results registry"
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableColumnVisibility
      initialColumnVisibility={RESULT_COLUMNS_INITIAL_VISIBILITY}
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState
          title="No results available"
          description="There are no demonstration results to display."
        />
      }
      filteredEmptyState={
        <EmptyState
          title="No results match these filters"
          description="Try adjusting or clearing the filters to see more of the registry."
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
