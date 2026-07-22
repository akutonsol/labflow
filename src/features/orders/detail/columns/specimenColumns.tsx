import type { ColumnDef } from "../../../../components/data/index.js";
import {
  WorkflowStatusBadge,
  SpecimenIntegrityBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import type { OrderSpecimenRow } from "../model/types.js";

const dash = <span className="text-fg-subtle">—</span>;

/**
 * Columns for an order's related specimens. Read-only; the accession is not a
 * link (no `/specimens/:id` route yet), rows are not clickable, and there are no
 * accessioning/barcode/mutation controls. A rejection reason shows as supporting
 * text only.
 */
export const specimenColumns: ColumnDef<OrderSpecimenRow>[] = [
  {
    accessorKey: "accessionNumber",
    header: "Accession",
    cell: ({ row }) => (
      <EntityIdentifier value={row.original.accessionNumber} />
    ),
    meta: { minWidth: "11rem" },
  },
  {
    accessorKey: "specimenType",
    header: "Type / container",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="text-fg">{row.original.specimenType}</span>
        <span className="text-xs text-fg-subtle">
          {row.original.containerType}
        </span>
      </span>
    ),
  },
  {
    accessorKey: "departmentName",
    header: "Department",
    cell: ({ row }) => (
      <span className="text-fg-muted">{row.original.departmentName}</span>
    ),
  },
  {
    accessorKey: "integrity",
    header: "Integrity",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-1">
        <SpecimenIntegrityBadge integrity={row.original.integrity} />
        {row.original.rejectionReason ? (
          <span className="text-xs text-fg-subtle">
            {row.original.rejectionReason}
          </span>
        ) : null}
      </span>
    ),
    meta: { minWidth: "10rem" },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <WorkflowStatusBadge workflow="specimen" status={row.original.status} />
    ),
  },
  {
    accessorKey: "collectedAt",
    header: "Collected",
    cell: ({ row }) =>
      row.original.collectedAt ? (
        <DateTimeText
          value={row.original.collectedAt}
          mode="datetime"
          size="sm"
        />
      ) : (
        dash
      ),
    meta: { minWidth: "9rem" },
  },
  {
    accessorKey: "receivedAt",
    header: "Received",
    cell: ({ row }) =>
      row.original.receivedAt ? (
        <DateTimeText
          value={row.original.receivedAt}
          mode="datetime"
          size="sm"
        />
      ) : (
        dash
      ),
    meta: { minWidth: "9rem" },
  },
  {
    accessorKey: "orderedTestCount",
    header: "Tests",
    cell: ({ row }) => (
      <span className="font-numeric tabular-nums text-fg">
        {row.original.orderedTestCount}
      </span>
    ),
    meta: { align: "right" },
  },
];
