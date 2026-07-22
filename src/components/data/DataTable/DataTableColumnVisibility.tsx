import { Columns3 } from "lucide-react";
import type { Table } from "@tanstack/react-table";
import { IconButton, Menu, MenuCheckboxItem } from "../../ui/index.js";

export interface DataTableColumnVisibilityProps<TData> {
  table: Table<TData>;
}

/**
 * Accessible column-visibility control built on the existing Menu primitive.
 * Only hideable columns are listed (checkbox semantics via MenuCheckboxItem).
 * The last remaining visible column can't be hidden, avoiding an unusable
 * all-hidden table. The menu closes on Escape and returns focus to the trigger.
 */
export function DataTableColumnVisibility<TData>({
  table,
}: DataTableColumnVisibilityProps<TData>) {
  const hideable = table.getAllColumns().filter((c) => c.getCanHide());
  const visibleCount = hideable.filter((c) => c.getIsVisible()).length;

  return (
    <Menu
      label="Toggle columns"
      trigger={
        <IconButton
          icon={Columns3}
          label="Toggle columns"
          variant="secondary"
        />
      }
    >
      {() => (
        <div className="flex flex-col">
          <p className="px-2.5 py-1.5 text-xs font-medium text-fg-subtle">
            Columns
          </p>
          {hideable.map((column) => {
            const label =
              typeof column.columnDef.header === "string"
                ? column.columnDef.header
                : (column.columnDef.meta?.visibilityLabel ?? column.id);
            const isVisible = column.getIsVisible();
            const isLastVisible = isVisible && visibleCount <= 1;
            return (
              <MenuCheckboxItem
                key={column.id}
                checked={isVisible}
                disabled={isLastVisible}
                onCheckedChange={(next) => column.toggleVisibility(next)}
              >
                {label}
              </MenuCheckboxItem>
            );
          })}
        </div>
      )}
    </Menu>
  );
}
