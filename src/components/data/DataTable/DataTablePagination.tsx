import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Table } from "@tanstack/react-table";
import { IconButton } from "../../ui/index.js";
import { SelectFilter } from "../SelectFilter/SelectFilter.js";

export interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  pageSizeOptions?: number[];
}

/**
 * Client-side pagination controls. Page numbers are one-based for humans while
 * TanStack's internal `pageIndex` stays zero-based. Boundary controls are truly
 * disabled; changing page size is handled safely by TanStack. No server state.
 */
export function DataTablePagination<TData>({
  table,
  pageSizeOptions,
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.getState().pagination;
  const pageCount = Math.max(1, table.getPageCount());
  const total = table.getFilteredRowModel().rows.length;
  const start = total === 0 ? 0 : pageIndex * pageSize + 1;
  const end = Math.min(total, (pageIndex + 1) * pageSize);

  return (
    <div className="flex flex-col gap-3 pt-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-fg-muted">
        <span className="font-medium tabular-nums text-fg">
          {start}–{end}
        </span>{" "}
        of <span className="tabular-nums">{total}</span>
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {pageSizeOptions && pageSizeOptions.length > 0 ? (
          <SelectFilter
            label="Rows per page"
            showLabel={false}
            value={String(pageSize)}
            onChange={(v) => table.setPageSize(Number(v))}
            options={pageSizeOptions.map((n) => ({
              value: String(n),
              label: `${n} / page`,
            }))}
            className="w-32"
          />
        ) : null}

        <span className="text-sm text-fg-muted">
          Page <span className="tabular-nums text-fg">{pageIndex + 1}</span> of{" "}
          <span className="tabular-nums">{pageCount}</span>
        </span>

        <div className="flex items-center gap-1">
          <IconButton
            icon={ChevronFirst}
            label="First page"
            variant="secondary"
            size="sm"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.setPageIndex(0)}
          />
          <IconButton
            icon={ChevronLeft}
            label="Previous page"
            variant="secondary"
            size="sm"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          />
          <IconButton
            icon={ChevronRight}
            label="Next page"
            variant="secondary"
            size="sm"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          />
          <IconButton
            icon={ChevronLast}
            label="Last page"
            variant="secondary"
            size="sm"
            disabled={!table.getCanNextPage()}
            onClick={() => table.setPageIndex(pageCount - 1)}
          />
        </div>
      </div>
    </div>
  );
}
