import { DataTable, EmptyState } from "../../../../components/data/index.js";
import { specimenColumns } from "../columns/specimenColumns.js";
import type { OrderSpecimenRow } from "../model/types.js";

export interface RelatedSpecimensTableProps {
  rows: readonly OrderSpecimenRow[];
}

/**
 * The specimens related to one order. Read-only; no pagination, no clickable
 * rows, no accessioning/mutation controls, no specimen detail links yet.
 */
export function RelatedSpecimensTable({ rows }: RelatedSpecimensTableProps) {
  return (
    <DataTable
      data={[...rows]}
      columns={specimenColumns}
      getRowId={(row) => row.specimenId}
      caption="Related specimens"
      enableSorting={false}
      enablePagination={false}
      density="compact"
      emptyState={
        <EmptyState
          title="No specimens"
          description="No specimens are associated with this order yet."
          variant="compact"
        />
      }
    />
  );
}
