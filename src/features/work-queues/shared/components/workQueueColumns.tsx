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
  WORK_STATUS_SORT_ORDER,
  EXCEPTION_SORT_ORDER,
} from "../model/index.js";
import type { WorkQueueRow } from "../model/types.js";

const LINK =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const dash = <span className="text-fg-subtle">—</span>;

const prioritySort = (a: Row<WorkQueueRow>, b: Row<WorkQueueRow>) =>
  PRIORITY_RANK[a.original.priority] - PRIORITY_RANK[b.original.priority];

const statusSort = (a: Row<WorkQueueRow>, b: Row<WorkQueueRow>) =>
  WORK_STATUS_SORT_ORDER.indexOf(a.original.workItemStatus) -
  WORK_STATUS_SORT_ORDER.indexOf(b.original.workItemStatus);

const excRank = (r: WorkQueueRow) =>
  r.operationalException === null
    ? EXCEPTION_SORT_ORDER.length + 1
    : EXCEPTION_SORT_ORDER.indexOf(r.operationalException);
const exceptionSort = (a: Row<WorkQueueRow>, b: Row<WorkQueueRow>) =>
  excRank(a.original) - excRank(b.original);

const equipmentSort = (a: Row<WorkQueueRow>, b: Row<WorkQueueRow>) => {
  const na = a.original.equipmentName ?? "￿"; // unassigned sorts last
  const nb = b.original.equipmentName ?? "￿";
  return na < nb ? -1 : na > nb ? 1 : 0;
};

const resultRank = (r: WorkQueueRow) => (r.hasResult ? 0 : 1);
const resultSort = (a: Row<WorkQueueRow>, b: Row<WorkQueueRow>) => {
  const diff = resultRank(a.original) - resultRank(b.original);
  if (diff !== 0) return diff;
  return (a.original.resultStatus ?? "") < (b.original.resultStatus ?? "")
    ? -1
    : 1;
};

const timingSort = (a: Row<WorkQueueRow>, b: Row<WorkQueueRow>) => {
  const ea = a.original.queuedAt
    ? toEpochMinutes(a.original.queuedAt)
    : Number.POSITIVE_INFINITY;
  const eb = b.original.queuedAt
    ? toEpochMinutes(b.original.queuedAt)
    : Number.POSITIVE_INFINITY;
  return ea - eb;
};

/**
 * Columns for the unified work queue. Cells compose shared status/display
 * primitives. The Specimen (accession) and Order links navigate to existing
 * detail routes; rows stay non-clickable and there are no workflow/mutation
 * controls, row menus, or checkboxes. Only fictional display fields — no patient
 * contact/DOB/sex/MRN, no assigned user, and no result values/interpretation.
 */
export const workQueueColumns: ColumnDef<WorkQueueRow>[] = [
  {
    accessorKey: "testName",
    header: "Work item",
    enableHiding: false, // essential
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="flex items-center gap-2">
          <EntityIdentifier value={row.original.testCode} size="sm" />
          <span className="truncate text-fg">{row.original.testName}</span>
        </span>
        <Link
          to={`/work-queues/items/${row.original.workItemId}`}
          className={`${LINK} w-fit`}
          aria-label={`View work item ${row.original.workItemId} — ${row.original.testCode} ${row.original.testName}`}
        >
          <EntityIdentifier value={row.original.workItemId} size="sm" />
        </Link>
      </span>
    ),
    meta: { visibilityLabel: "Work item", minWidth: "14rem" },
  },
  {
    accessorKey: "accessionNumber",
    header: "Specimen",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <Link
          to={`/specimens/${row.original.specimenId}`}
          className={LINK}
          aria-label={`View specimen ${row.original.accessionNumber}`}
        >
          <EntityIdentifier value={row.original.accessionNumber} size="sm" />
        </Link>
        <span className="text-xs text-fg-subtle">
          {row.original.specimenTypeLabel}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Specimen", minWidth: "11rem" },
  },
  {
    accessorKey: "orderNumber",
    header: "Order",
    cell: ({ row }) => (
      <Link
        to={`/orders/${row.original.orderId}`}
        className={LINK}
        aria-label={`View order ${row.original.orderNumber}`}
      >
        <EntityIdentifier value={row.original.orderNumber} size="sm" />
      </Link>
    ),
    meta: { visibilityLabel: "Order", minWidth: "9rem" },
  },
  {
    accessorKey: "priority",
    header: "Priority",
    sortingFn: prioritySort,
    cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
    meta: { visibilityLabel: "Priority" },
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
    accessorKey: "departmentName",
    header: "Department",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <Link
          to={`/work-queues/${row.original.departmentId}`}
          className={`${LINK} truncate text-fg`}
          aria-label={`View ${row.original.departmentName} work queue`}
        >
          {row.original.departmentName}
        </Link>
        <span className="text-xs text-fg-subtle">
          {row.original.departmentCode}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Department", minWidth: "10rem" },
  },
  {
    accessorKey: "workItemStatus",
    header: "Work status",
    enableHiding: false, // essential
    sortingFn: statusSort,
    cell: ({ row }) => (
      <WorkflowStatusBadge
        workflow="workItem"
        status={row.original.workItemStatus}
      />
    ),
    meta: { visibilityLabel: "Work status" },
  },
  {
    id: "specimenContext",
    accessorFn: (row) => row.specimenStatus,
    header: "Specimen status",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-1">
        <WorkflowStatusBadge
          workflow="specimen"
          status={row.original.specimenStatus}
        />
        <SpecimenIntegrityBadge integrity={row.original.integrity} />
      </span>
    ),
    meta: { visibilityLabel: "Specimen status", minWidth: "11rem" },
  },
  {
    id: "equipment",
    accessorFn: (row) => row.equipmentName ?? "",
    header: "Equipment",
    sortingFn: equipmentSort,
    cell: ({ row }) =>
      row.original.equipmentName ? (
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-fg">{row.original.equipmentName}</span>
          {row.original.equipmentStatus ? (
            <WorkflowStatusBadge
              workflow="equipment"
              status={row.original.equipmentStatus}
            />
          ) : null}
        </span>
      ) : (
        <span className="text-sm text-fg-subtle">Unassigned</span>
      ),
    meta: { visibilityLabel: "Equipment", minWidth: "11rem" },
  },
  {
    id: "exception",
    accessorFn: (row) => row.operationalExceptionLabel ?? "",
    header: "Exception",
    sortingFn: exceptionSort,
    cell: ({ row }) =>
      row.original.operationalExceptionLabel ? (
        <span className="text-sm text-warning">
          {row.original.operationalExceptionLabel}
        </span>
      ) : (
        <span className="text-sm text-fg-subtle">None recorded</span>
      ),
    meta: { visibilityLabel: "Exception", minWidth: "11rem" },
  },
  {
    id: "result",
    accessorFn: (row) => (row.hasResult ? 1 : 0),
    header: "Result",
    sortingFn: resultSort,
    cell: ({ row }) =>
      row.original.hasResult && row.original.resultStatus ? (
        <WorkflowStatusBadge
          workflow="result"
          status={row.original.resultStatus}
        />
      ) : (
        <span className="text-sm text-fg-subtle">No result recorded</span>
      ),
    meta: { visibilityLabel: "Result", minWidth: "10rem" },
  },
  {
    id: "timing",
    accessorFn: (row) => row.queuedAt ?? "",
    header: "Timing",
    sortingFn: timingSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        {row.original.queuedAt ? (
          <span className="text-xs text-fg-subtle">
            Queued{" "}
            <DateTimeText
              value={row.original.queuedAt}
              mode="datetime"
              size="sm"
            />
          </span>
        ) : (
          dash
        )}
        {row.original.completedAt ? (
          <span className="text-xs text-fg-subtle">
            Completed{" "}
            <DateTimeText
              value={row.original.completedAt}
              mode="datetime"
              size="sm"
            />
          </span>
        ) : row.original.startedAt ? (
          <span className="text-xs text-fg-subtle">
            Started{" "}
            <DateTimeText
              value={row.original.startedAt}
              mode="datetime"
              size="sm"
            />
          </span>
        ) : null}
      </span>
    ),
    meta: { visibilityLabel: "Timing", minWidth: "12rem" },
  },
];
