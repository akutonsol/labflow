import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { flexRender, type Table } from "@tanstack/react-table";
import { cn } from "../../../lib/cn.js";

function alignClass(align: "left" | "right" | "center" | undefined): string {
  return align === "right"
    ? "text-right"
    : align === "center"
      ? "text-center"
      : "text-left";
}

/** Renders `<thead>` from TanStack header groups with accessible sort controls. */
export function DataTableHeader<TData>({ table }: { table: Table<TData> }) {
  return (
    <thead>
      {table.getHeaderGroups().map((headerGroup) => (
        <tr key={headerGroup.id} className="border-b border-border">
          {headerGroup.headers.map((header) => {
            const column = header.column;
            const canSort = column.getCanSort();
            const sorted = column.getIsSorted(); // false | "asc" | "desc"
            const align = column.columnDef.meta?.align;
            const ariaSort = !canSort
              ? undefined
              : sorted === "asc"
                ? "ascending"
                : sorted === "desc"
                  ? "descending"
                  : "none";
            const headerText =
              typeof column.columnDef.header === "string"
                ? column.columnDef.header
                : (column.columnDef.meta?.visibilityLabel ?? column.id);
            const sortLabel =
              sorted === "asc"
                ? `Sorted by ${headerText} ascending. Activate to sort descending.`
                : sorted === "desc"
                  ? `Sorted by ${headerText} descending. Activate to clear sorting.`
                  : `Sort by ${headerText}`;
            const SortIcon =
              sorted === "asc"
                ? ArrowUp
                : sorted === "desc"
                  ? ArrowDown
                  : ChevronsUpDown;

            return (
              <th
                key={header.id}
                colSpan={header.colSpan}
                scope="col"
                aria-sort={ariaSort}
                style={
                  column.columnDef.meta?.minWidth
                    ? { minWidth: column.columnDef.meta.minWidth }
                    : undefined
                }
                className={cn(
                  "px-3 py-2.5 text-xs font-semibold tracking-wide text-fg-muted uppercase",
                  alignClass(align),
                )}
              >
                {header.isPlaceholder ? null : canSort ? (
                  <button
                    type="button"
                    onClick={column.getToggleSortingHandler()}
                    aria-label={sortLabel}
                    className={cn(
                      "-mx-1 inline-flex items-center gap-1 rounded-control px-1 py-0.5",
                      "transition-colors duration-fast ease-standard motion-reduce:transition-none hover:text-fg",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      align === "right" && "flex-row-reverse",
                    )}
                  >
                    <span>
                      {flexRender(column.columnDef.header, header.getContext())}
                    </span>
                    <SortIcon
                      className={cn(
                        "size-3.5 shrink-0",
                        sorted ? "text-fg" : "text-fg-subtle",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <span>
                    {flexRender(column.columnDef.header, header.getContext())}
                  </span>
                )}
              </th>
            );
          })}
        </tr>
      ))}
    </thead>
  );
}
