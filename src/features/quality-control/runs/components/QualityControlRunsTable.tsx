import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import type { SortingState } from "../../../../components/data/index.js";
import {
  qualityControlRunColumns,
  QC_RUN_COLUMNS_INITIAL_VISIBILITY,
} from "../columns/qualityControlRunColumns.js";
import type { QcRunListRow } from "../model/types.js";

/** Default order matches the model: newest stored timestamp first. */
const INITIAL_SORTING: SortingState = [{ id: "timing", desc: true }];

export interface QualityControlRunsTableProps {
  rows: readonly QcRunListRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
}

/**
 * The QC Runs Registry table. Composes the shared DataTable with the QC-run
 * columns and both empty states. QC run and Status are pinned (non-hideable);
 * Department and Timing start hidden and are available through column visibility.
 * Rows are **not** clickable and the run id is **not** a link (the detail route is
 * not built yet). There are no workflow/mutation controls, row menus, checkboxes,
 * or batch selection. Horizontal scroll stays inside the table region.
 */
export function QualityControlRunsTable({
  rows,
  isFiltered,
  resetSignal,
  onClearFilters,
}: QualityControlRunsTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={qualityControlRunColumns}
      getRowId={(row) => row.runId}
      caption="Quality-control runs registry"
      enableSorting
      initialSorting={INITIAL_SORTING}
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableColumnVisibility
      initialColumnVisibility={QC_RUN_COLUMNS_INITIAL_VISIBILITY}
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState
          title="No QC runs available"
          description="There are no demonstration quality-control runs to display."
        />
      }
      filteredEmptyState={
        <EmptyState
          title="No QC runs match these filters"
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
