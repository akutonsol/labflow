import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import { orderColumns } from "../columns/orderColumns.js";
import type { OrderListRow } from "../model/types.js";

export interface OrdersTableProps {
  rows: readonly OrderListRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
}

/**
 * The orders table. Composes the shared DataTable with order columns and both
 * empty states. Rows are not clickable and there are no detail links (no detail
 * route in Phase 3A). Sorting/pagination/column-visibility are on; horizontal
 * scroll stays inside the table region.
 */
export function OrdersTable({
  rows,
  isFiltered,
  resetSignal,
  onClearFilters,
}: OrdersTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={orderColumns}
      getRowId={(row) => row.orderId}
      caption="Orders"
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableColumnVisibility
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState
          title="No orders available"
          description="There are no demonstration orders to display."
        />
      }
      filteredEmptyState={
        <EmptyState
          title="No orders match these filters"
          description="Try adjusting or clearing the filters to see more orders."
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
