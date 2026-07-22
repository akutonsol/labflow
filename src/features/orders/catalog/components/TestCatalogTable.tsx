import * as React from "react";
import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import { buildTestCatalogColumns } from "../columns/testCatalogColumns.js";
import type { CatalogTestRow } from "../model/types.js";

export interface TestCatalogTableProps {
  rows: readonly CatalogTestRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
  /** Open the in-page detail panel for a test. */
  onSelect: (testDefinitionId: string) => void;
  /** The currently selected test id, for per-row action context. */
  selectedId: string | null;
}

/**
 * The test-catalog table. Composes the shared DataTable with catalog columns and
 * both empty states. Rows are not clickable; the only per-row action is an
 * explicit "View details" button. Sorting/pagination/column-visibility are on;
 * horizontal scroll stays inside the table region.
 */
export function TestCatalogTable({
  rows,
  isFiltered,
  resetSignal,
  onClearFilters,
  onSelect,
  selectedId,
}: TestCatalogTableProps) {
  const columns = React.useMemo(
    () => buildTestCatalogColumns({ onSelect, selectedId }),
    [onSelect, selectedId],
  );

  return (
    <DataTable
      data={[...rows]}
      columns={columns}
      getRowId={(row) => row.testDefinitionId}
      caption="Test catalog"
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25]}
      enableColumnVisibility
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState
          title="No tests available"
          description="There are no demonstration catalog tests to display."
        />
      }
      filteredEmptyState={
        <EmptyState
          title="No tests match these filters"
          description="Try adjusting or clearing the filters to see more tests."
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
