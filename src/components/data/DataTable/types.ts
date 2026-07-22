/**
 * DataTable types. We use TanStack Table's `ColumnDef` directly (re-exported
 * below) rather than inventing a column system, and extend its `ColumnMeta` via
 * TanStack's supported module-augmentation mechanism with a few presentation
 * hints. No laboratory-entity assumptions live here.
 */
import type { RowData } from "@tanstack/react-table";

export interface DataTableColumnMeta {
  /** Human-readable label for the column-visibility menu. */
  visibilityLabel?: string;
  /** Cell/header alignment. Defaults to left. */
  align?: "left" | "right" | "center";
  /** Minimum column width, e.g. "8rem". */
  minWidth?: string;
}

// The augmentation must mirror TanStack's generic signature; the params are
// unused here and the body is intentionally just the extension.
/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-object-type */
declare module "@tanstack/react-table" {
  interface ColumnMeta<
    TData extends RowData,
    TValue,
  > extends DataTableColumnMeta {}
}
/* eslint-enable @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-object-type */

export type {
  ColumnDef,
  SortingState,
  VisibilityState,
  Table,
  Row,
  Column,
  Header,
  HeaderGroup,
} from "@tanstack/react-table";
