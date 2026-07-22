import { Link } from "react-router-dom";
import type { ColumnDef, Row } from "../../../../components/data/index.js";
import {
  WorkflowStatusBadge,
  SpecimenIntegrityBadge,
  PriorityBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  PRIORITY_RANK,
  SPECIMEN_STATUS_SORT_ORDER,
  SPECIMEN_INTEGRITY_SORT_ORDER,
} from "../model/index.js";
import type { SpecimenListRow } from "../model/types.js";

const ORDER_LINK_CLASS =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Priority sort: STAT → urgent → routine (business order, not alphabetical). */
function prioritySort(
  a: Row<SpecimenListRow>,
  b: Row<SpecimenListRow>,
): number {
  return (
    PRIORITY_RANK[a.original.priority] - PRIORITY_RANK[b.original.priority]
  );
}

/** Status sort: documented specimen lifecycle order, not alphabetical. */
function statusSort(a: Row<SpecimenListRow>, b: Row<SpecimenListRow>): number {
  return (
    SPECIMEN_STATUS_SORT_ORDER.indexOf(a.original.status) -
    SPECIMEN_STATUS_SORT_ORDER.indexOf(b.original.status)
  );
}

/** Integrity sort: documented integrity order, not alphabetical. */
function integritySort(
  a: Row<SpecimenListRow>,
  b: Row<SpecimenListRow>,
): number {
  return (
    SPECIMEN_INTEGRITY_SORT_ORDER.indexOf(a.original.integrity) -
    SPECIMEN_INTEGRITY_SORT_ORDER.indexOf(b.original.integrity)
  );
}

/** Date sort: epoch-parsed received time (missing sorts last), never strings. */
function receivedSort(
  a: Row<SpecimenListRow>,
  b: Row<SpecimenListRow>,
): number {
  const ea = a.original.receivedAt
    ? toEpochMinutes(a.original.receivedAt)
    : Number.POSITIVE_INFINITY;
  const eb = b.original.receivedAt
    ? toEpochMinutes(b.original.receivedAt)
    : Number.POSITIVE_INFINITY;
  return ea - eb;
}

/**
 * Columns for the specimen list. Cells compose the shared status/display
 * primitives. The Order number links to its detail route; the accession is
 * **not** a link (no `/specimens/:id` route in Phase 4A). Rows stay
 * non-clickable and there are no accessioning/rejection/barcode controls. Only
 * fictional display fields — no patient contact, DOB, sex, MRN, or clinical note.
 */
export const specimenColumns: ColumnDef<SpecimenListRow>[] = [
  {
    accessorKey: "accessionNumber",
    header: "Accession",
    enableHiding: false, // essential
    cell: ({ row }) => (
      <Link
        to={`/specimens/${row.original.specimenId}`}
        className={ORDER_LINK_CLASS}
        aria-label={`View specimen ${row.original.accessionNumber}`}
      >
        <EntityIdentifier value={row.original.accessionNumber} />
      </Link>
    ),
    meta: { visibilityLabel: "Accession", minWidth: "11rem" },
  },
  {
    accessorKey: "orderNumber",
    header: "Order",
    cell: ({ row }) => (
      <Link
        to={`/orders/${row.original.orderId}`}
        className={ORDER_LINK_CLASS}
        aria-label={`View order ${row.original.orderNumber}`}
      >
        <EntityIdentifier value={row.original.orderNumber} />
      </Link>
    ),
    meta: { visibilityLabel: "Order", minWidth: "10rem" },
  },
  {
    accessorKey: "patientDisplayName",
    header: "Patient",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-fg">
          {row.original.patientDisplayName}
        </span>
        <EntityIdentifier value={row.original.demoPatientId} size="sm" />
      </span>
    ),
    meta: { visibilityLabel: "Patient", minWidth: "10rem" },
  },
  {
    accessorKey: "specimenTypeLabel",
    header: "Specimen",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="text-fg">{row.original.specimenTypeLabel}</span>
        <span className="text-xs text-fg-subtle">
          {row.original.containerTypeLabel}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Specimen", minWidth: "9rem" },
  },
  {
    accessorKey: "departmentName",
    header: "Department",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-fg">{row.original.departmentName}</span>
        <span className="text-xs text-fg-subtle">
          {row.original.departmentCode}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Department", minWidth: "10rem" },
  },
  {
    accessorKey: "priority",
    header: "Priority",
    sortingFn: prioritySort,
    cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
    meta: { visibilityLabel: "Priority" },
  },
  {
    accessorKey: "integrity",
    header: "Integrity",
    sortingFn: integritySort,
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
    meta: { visibilityLabel: "Integrity", minWidth: "11rem" },
  },
  {
    accessorKey: "status",
    header: "Status",
    enableHiding: false, // essential
    sortingFn: statusSort,
    cell: ({ row }) => (
      <WorkflowStatusBadge workflow="specimen" status={row.original.status} />
    ),
    meta: { visibilityLabel: "Status" },
  },
  {
    id: "received",
    accessorFn: (row) => row.receivedAt ?? "",
    header: "Received",
    sortingFn: receivedSort,
    cell: ({ row }) =>
      row.original.receivedAt ? (
        <span className="flex min-w-0 flex-col">
          <DateTimeText
            value={row.original.receivedAt}
            mode="datetime"
            size="sm"
          />
        </span>
      ) : (
        <span className="flex min-w-0 flex-col">
          <span className="text-sm text-fg-subtle">Not received</span>
          {row.original.collectedAt ? (
            <span className="text-xs text-fg-subtle">
              Collected{" "}
              <DateTimeText
                value={row.original.collectedAt}
                mode="datetime"
                size="sm"
              />
            </span>
          ) : null}
        </span>
      ),
    meta: { visibilityLabel: "Received", minWidth: "11rem" },
  },
  {
    id: "tests",
    accessorFn: (row) => row.orderedTestCount,
    header: "Tests",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-fg">{row.original.testSummary}</span>
        <span className="text-xs text-fg-subtle">
          {row.original.orderedTestCount}{" "}
          {row.original.orderedTestCount === 1 ? "test" : "tests"}
          {row.original.aliquotCount > 0
            ? ` · ${row.original.aliquotCount} aliquot${row.original.aliquotCount === 1 ? "" : "s"}`
            : ""}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Tests", minWidth: "11rem" },
  },
];
