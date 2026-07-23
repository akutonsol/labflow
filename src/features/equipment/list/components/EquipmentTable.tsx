import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  equipmentColumns,
  EQUIPMENT_COLUMNS_INITIAL_VISIBILITY,
} from "../columns/equipmentColumns.js";
import type { EquipmentListRow } from "../model/types.js";

export interface EquipmentTableProps {
  rows: readonly EquipmentListRow[];
  isFiltered: boolean;
  /** Changes whenever filters change, so the table returns to page one. */
  resetSignal: string;
  /** Clears all filters — the filtered-empty state's action. */
  onClearFilters: () => void;
}

/**
 * The Equipment Registry table. Composes the shared DataTable with the equipment
 * columns and both empty states. Equipment and Status are pinned (non-hideable);
 * Facility and Last serviced start hidden and are available through column
 * visibility. Rows are **not** clickable and the equipment id is **not** a link
 * (the detail route is not built yet). There are no control/action columns, row
 * menus, checkboxes, batch selection, or connect/restart/calibrate/service
 * controls. Horizontal scroll stays inside the table region. The registry does not
 * default-sort by readiness — the model's default order is a display ordering only.
 */
export function EquipmentTable({
  rows,
  isFiltered,
  resetSignal,
  onClearFilters,
}: EquipmentTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={equipmentColumns}
      getRowId={(row) => row.equipmentId}
      caption="Equipment registry"
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableColumnVisibility
      initialColumnVisibility={EQUIPMENT_COLUMNS_INITIAL_VISIBILITY}
      resetPageSignal={resetSignal}
      isFiltered={isFiltered}
      emptyState={
        <EmptyState
          title="No equipment records available"
          description="There are no demonstration equipment records to display."
        />
      }
      filteredEmptyState={
        <EmptyState
          title="No equipment records match these filters"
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
