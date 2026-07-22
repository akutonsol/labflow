import { Link } from "react-router-dom";
import type { ColumnDef } from "../../../components/data/index.js";
import {
  PriorityBadge,
  WorkflowStatusBadge,
  OperationalExceptionBadge,
} from "../../../components/status/index.js";
import { EntityIdentifier } from "../../../components/display/index.js";
import { cn } from "../../../lib/cn.js";
import type { PriorityQueueRow } from "../model/types.js";
import { dueLabel } from "../components/format.js";

const LINK_CLASS =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Columns for the dashboard priority work queue. Cells compose the shared
 * status/display primitives; the work-item and accession identifiers link to
 * the existing top-level `/work-queues` and `/specimens` routes (never to
 * unimplemented detail pages). No patient information, no assignment controls.
 */
export const priorityWorkQueueColumns: ColumnDef<PriorityQueueRow>[] = [
  {
    accessorKey: "priority",
    header: "Priority",
    cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
  },
  {
    accessorKey: "workItemId",
    header: "Work item",
    cell: ({ row }) => (
      <Link
        to="/work-queues"
        className={LINK_CLASS}
        aria-label={`Work item ${row.original.workItemId} — open work queues`}
      >
        <EntityIdentifier value={row.original.workItemId} />
      </Link>
    ),
  },
  {
    accessorKey: "accessionNumber",
    header: "Accession",
    cell: ({ row }) =>
      row.original.accessionNumber ? (
        <Link
          to="/specimens"
          className={LINK_CLASS}
          aria-label={`Accession ${row.original.accessionNumber} — open specimens`}
        >
          <EntityIdentifier value={row.original.accessionNumber} />
        </Link>
      ) : (
        <span className="text-fg-subtle">—</span>
      ),
  },
  {
    accessorKey: "testName",
    header: "Test",
    cell: ({ row }) => (
      <span className="text-fg">
        {row.original.testName ?? row.original.testCode ?? "—"}
      </span>
    ),
  },
  {
    accessorKey: "departmentName",
    header: "Department",
    cell: ({ row }) => (
      <span className="text-fg-muted">
        {row.original.departmentName ?? row.original.departmentCode ?? "—"}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span className="flex flex-wrap items-center gap-1.5">
        <WorkflowStatusBadge workflow="workItem" status={row.original.status} />
        {row.original.operationalException ? (
          <OperationalExceptionBadge
            exception={row.original.operationalException}
          />
        ) : null}
      </span>
    ),
  },
  {
    accessorKey: "targetCompletionAt",
    header: "Due",
    cell: ({ row }) => (
      <span
        className={cn(
          "whitespace-nowrap text-sm",
          row.original.isOverdue ? "font-medium text-warning" : "text-fg-muted",
        )}
      >
        {dueLabel(row.original)}
      </span>
    ),
  },
  {
    accessorKey: "assignedStaffName",
    header: "Assignment",
    cell: ({ row }) => (
      <span className="text-fg-muted">
        {row.original.assignedStaffName ?? "Unassigned"}
      </span>
    ),
  },
];
