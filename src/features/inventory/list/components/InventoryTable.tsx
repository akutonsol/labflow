import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  inventoryColumns,
  INVENTORY_COLUMNS_INITIAL_VISIBILITY,
} from "../columns/inventoryColumns.js";
import type { InventoryListRow } from "../model/types.js";

export interface InventoryTableProps {
  rows: readonly InventoryListRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
}

/**
 * The Inventory Registry table. Composes the shared DataTable with the inventory
 * columns and both empty states. Inventory item and Status are pinned
 * (non-hideable); Manufacturer and Latest received/opened start hidden and are
 * available through column visibility. Rows are **not** clickable and the item
 * id/name is **not** a link (the detail route is not built yet). There are no
 * action columns, row menus, checkboxes, batch selection, or reorder/receive/adjust/
 * transfer/discard/quarantine/scan controls. Horizontal scroll stays inside the
 * table region. The default order is a display ordering only — not a purchasing
 * priority.
 */
export function InventoryTable({
  rows,
  isFiltered,
  resetSignal,
  onClearFilters,
}: InventoryTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={inventoryColumns}
      getRowId={(row) => row.itemId}
      caption="Inventory registry"
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableColumnVisibility
      initialColumnVisibility={INVENTORY_COLUMNS_INITIAL_VISIBILITY}
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState
          title="No inventory items available"
          description="There are no demonstration inventory items to display."
        />
      }
      filteredEmptyState={
        <EmptyState
          title="No inventory items match these filters"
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
