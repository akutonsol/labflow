import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { orderedTestColumns } from "../columns/orderedTestColumns.js";
import type { OrderTestRow } from "../model/types.js";

export interface OrderedTestsTableProps {
  rows: readonly OrderTestRow[];
}

/**
 * The ordered tests for one order. Small per-order collection: no pagination,
 * no column-visibility, no clickable rows, no links to unimplemented routes.
 */
export function OrderedTestsTable({ rows }: OrderedTestsTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={orderedTestColumns}
      getRowId={(row) => row.orderedTestId}
      caption="Ordered tests"
      enableSorting={false}
      enablePagination={false}
      density="compact"
      emptyState={
        <EmptyState
          title="No ordered tests"
          description="This order has no ordered tests."
          variant="compact"
        />
      }
    />
  );
}
