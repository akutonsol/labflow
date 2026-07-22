import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { cn } from "../../../lib/cn.js";
import { DataTableHeader } from "./DataTableHeader.js";
import { DataTablePagination } from "./DataTablePagination.js";
import { DataTableColumnVisibility } from "./DataTableColumnVisibility.js";
import { LoadingState } from "../states/LoadingState.js";
import { TableSkeleton } from "../states/TableSkeleton.js";

export interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData>[];
  /** Stable, explicit row id (no implicit string index). */
  getRowId: (row: TData, index: number) => string;
  /** Accessible caption (rendered visually hidden) — provide this or `ariaLabel`. */
  caption?: string;
  ariaLabel?: string;

  initialSorting?: SortingState;
  enableSorting?: boolean;

  enablePagination?: boolean;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  /**
   * When this value changes, pagination resets to the first page. Pass a
   * caller-owned signal (e.g. serialized filter state) so filtering returns the
   * user to page one. Domain-agnostic: the table only watches the value.
   */
  resetPageSignal?: unknown;

  enableColumnVisibility?: boolean;
  initialColumnVisibility?: VisibilityState;

  density?: "comfortable" | "compact";
  /** Optional toolbar content (e.g. a FilterBar) rendered above the table. */
  toolbar?: React.ReactNode;

  // ---- states ----
  loading?: boolean;
  /** A rendered error node (e.g. <ErrorState/>). Shown instead of the table. */
  error?: React.ReactNode;
  /** Shown when there is no source data at all. */
  emptyState?: React.ReactNode;
  /** Shown when filtering removed all rows (distinct from "no records yet"). */
  filteredEmptyState?: React.ReactNode;
  /** Which empty message to use when `data` is empty. */
  isFiltered?: boolean;

  className?: string;
}

/**
 * A generic, client-side, accessible table built on TanStack Table. It owns
 * sorting / pagination / column-visibility view state and renders the visual
 * presentation. It does not fetch, filter (search/filter belong to the caller),
 * mutate its input, or import domain repositories/schemas.
 */
export function DataTable<TData>({
  data,
  columns,
  getRowId,
  caption,
  ariaLabel,
  initialSorting = [],
  enableSorting = true,
  enablePagination = true,
  initialPageSize = 10,
  pageSizeOptions = [10, 25, 50],
  resetPageSignal,
  enableColumnVisibility = false,
  initialColumnVisibility = {},
  density = "comfortable",
  toolbar,
  loading = false,
  error,
  emptyState,
  filteredEmptyState,
  isFiltered = false,
  className,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting);
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>(initialColumnVisibility);

  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    enableSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    ...(enablePagination
      ? { getPaginationRowModel: getPaginationRowModel() }
      : {}),
    initialState: enablePagination
      ? { pagination: { pageIndex: 0, pageSize: initialPageSize } }
      : {},
  });

  // Return to the first page when the caller's reset signal changes (e.g. a
  // filter changed). Fires once harmlessly on mount (page is already 0).
  React.useEffect(() => {
    if (enablePagination) table.setPageIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetPageSignal]);

  const accessibleName = caption ?? ariaLabel ?? "Data table";
  const visibleColumnCount = table.getVisibleLeafColumns().length;
  const rows = table.getRowModel().rows;
  const cellPad = density === "compact" ? "px-3 py-1.5" : "px-3 py-3";
  const panel = "rounded-card border border-border bg-surface";

  const toolbarRow =
    toolbar || enableColumnVisibility ? (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">{toolbar}</div>
        {enableColumnVisibility ? (
          <div className="shrink-0">
            <DataTableColumnVisibility table={table} />
          </div>
        ) : null}
      </div>
    ) : null;

  // Loading — skeleton (aria-hidden) plus an accessible status; no partial table.
  if (loading) {
    return (
      <div className={cn("flex min-w-0 flex-col gap-4", className)}>
        {toolbarRow}
        <div className={panel} aria-label={accessibleName}>
          <TableSkeleton
            rows={Math.min(Math.max(initialPageSize, 3), 8)}
            columns={Math.max(1, visibleColumnCount)}
          />
        </div>
        <LoadingState variant="inline" visuallyHiddenLabel />
      </div>
    );
  }

  // Error — restrained error node instead of the table.
  if (error) {
    return (
      <div className={cn("flex min-w-0 flex-col gap-4", className)}>
        {toolbarRow}
        <div className={panel}>{error}</div>
      </div>
    );
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)}>
      {toolbarRow}
      <div className={cn(panel, "overflow-hidden")}>
        {/* Table region scrolls horizontally on its own; the page never does. */}
        <div className="overflow-x-auto">
          <table
            className="w-full border-collapse text-sm"
            aria-label={caption ? undefined : accessibleName}
          >
            {caption ? <caption className="sr-only">{caption}</caption> : null}
            <DataTableHeader table={table} />
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={Math.max(1, visibleColumnCount)}>
                    {isFiltered ? filteredEmptyState : emptyState}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-divider last:border-0 hover:bg-hover"
                  >
                    {row.getVisibleCells().map((cell) => {
                      const align = cell.column.columnDef.meta?.align;
                      return (
                        <td
                          key={cell.id}
                          className={cn(
                            cellPad,
                            "align-middle text-fg",
                            align === "right" && "text-right",
                            align === "center" && "text-center",
                          )}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {enablePagination && rows.length > 0 ? (
        <DataTablePagination table={table} pageSizeOptions={pageSizeOptions} />
      ) : null}
    </div>
  );
}
