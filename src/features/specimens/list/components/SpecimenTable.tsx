import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import { specimenColumns } from "../columns/specimenColumns.js";
import type { SpecimenListRow } from "../model/types.js";

export interface SpecimenTableProps {
  rows: readonly SpecimenListRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
}

/**
 * The specimen table. Composes the shared DataTable with specimen columns and
 * both empty states. Rows are not clickable and there is no specimen-detail
 * link (no detail route in Phase 4A); the Order number is the only per-row link.
 * Sorting/pagination/column-visibility are on; horizontal scroll stays inside
 * the table region.
 */
export function SpecimenTable({
  rows,
  isFiltered,
  resetSignal,
  onClearFilters,
}: SpecimenTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={specimenColumns}
      getRowId={(row) => row.specimenId}
      caption="Specimens"
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableColumnVisibility
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState
          title="No specimens available"
          description="There are no demonstration specimens to display."
        />
      }
      filteredEmptyState={
        <EmptyState
          title="No specimens match these filters"
          description="Try adjusting or clearing the filters to see more specimens."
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
