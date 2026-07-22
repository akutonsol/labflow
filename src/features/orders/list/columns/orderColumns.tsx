import { Link } from "react-router-dom";
import type { ColumnDef, Row } from "../../../../components/data/index.js";
import {
  PriorityBadge,
  WorkflowStatusBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { OrderListRow } from "../model/types.js";
import { PRIORITY_RANK, ORDER_STATUS_SORT_ORDER } from "../model/index.js";

const ORDER_LINK_CLASS =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Priority sort: STAT → urgent → routine (business order, not alphabetical). */
function prioritySort(a: Row<OrderListRow>, b: Row<OrderListRow>): number {
  return (
    PRIORITY_RANK[a.original.priority] - PRIORITY_RANK[b.original.priority]
  );
}

/** Status sort: documented operational order, not alphabetical. */
function statusSort(a: Row<OrderListRow>, b: Row<OrderListRow>): number {
  return (
    ORDER_STATUS_SORT_ORDER.indexOf(a.original.status) -
    ORDER_STATUS_SORT_ORDER.indexOf(b.original.status)
  );
}

/** Date sort: deterministic epoch-parsed time, never display strings. */
function orderedAtSort(a: Row<OrderListRow>, b: Row<OrderListRow>): number {
  return (
    toEpochMinutes(a.original.orderedAt) - toEpochMinutes(b.original.orderedAt)
  );
}

/**
 * Columns for the orders list. Cells compose the shared display/status
 * primitives. The Order number is an explicit link to the detail route (rows
 * themselves stay non-clickable). No patient contact/diagnosis/history — only
 * fictional display fields; patient names are never linked.
 */
export const orderColumns: ColumnDef<OrderListRow>[] = [
  {
    accessorKey: "orderNumber",
    header: "Order",
    enableHiding: false, // essential
    cell: ({ row }) => (
      <Link
        to={`/orders/${row.original.orderId}`}
        className={ORDER_LINK_CLASS}
        aria-label={`View order ${row.original.orderNumber}`}
      >
        <EntityIdentifier value={row.original.orderNumber} />
      </Link>
    ),
    meta: { visibilityLabel: "Order" },
  },
  {
    accessorKey: "patientDisplayName",
    header: "Patient",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-fg">
          {row.original.patientDisplayName}
        </span>
        <EntityIdentifier value={row.original.patientId} size="sm" />
      </span>
    ),
    meta: { visibilityLabel: "Patient", minWidth: "10rem" },
  },
  {
    accessorKey: "clientName",
    header: "Client",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-fg">{row.original.clientName}</span>
        <span className="truncate text-xs text-fg-subtle">
          {row.original.providerDisplayName}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Client", minWidth: "11rem" },
  },
  {
    id: "tests",
    header: "Tests",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="text-fg">{row.original.testSummary}</span>
        <span className="truncate text-xs text-fg-subtle">
          {row.original.departments.map((d) => d.code).join(" · ") || "—"}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Tests", minWidth: "12rem" },
  },
  {
    accessorKey: "collectionSiteName",
    header: "Collection site",
    cell: ({ row }) => (
      <span className="text-fg-muted">{row.original.collectionSiteName}</span>
    ),
    meta: { visibilityLabel: "Collection site", minWidth: "11rem" },
  },
  {
    accessorKey: "priority",
    header: "Priority",
    sortingFn: prioritySort,
    cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
    meta: { visibilityLabel: "Priority" },
  },
  {
    accessorKey: "status",
    header: "Status",
    enableHiding: false, // essential
    sortingFn: statusSort,
    cell: ({ row }) => (
      <WorkflowStatusBadge workflow="order" status={row.original.status} />
    ),
    meta: { visibilityLabel: "Status" },
  },
  {
    accessorKey: "orderedAt",
    header: "Ordered",
    sortingFn: orderedAtSort,
    cell: ({ row }) => (
      <DateTimeText value={row.original.orderedAt} mode="datetime" size="sm" />
    ),
    meta: { visibilityLabel: "Ordered", minWidth: "9rem" },
  },
  {
    accessorKey: "specimenCount",
    header: "Specimens",
    cell: ({ row }) => (
      <span className="flex items-baseline gap-1 font-numeric tabular-nums">
        <span className="text-fg">{row.original.specimenCount}</span>
        {row.original.receivedSpecimenCount > 0 ? (
          <span className="text-xs text-fg-subtle">
            {row.original.receivedSpecimenCount} received
          </span>
        ) : null}
      </span>
    ),
    meta: { visibilityLabel: "Specimens", align: "right" },
  },
];
