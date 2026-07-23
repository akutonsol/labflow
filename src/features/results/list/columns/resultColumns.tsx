import { Link } from "react-router-dom";
import type { ColumnDef, Row } from "../../../../components/data/index.js";
import {
  WorkflowStatusBadge,
  PriorityBadge,
  ResultInterpretationBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
  LaboratoryValue,
} from "../../../../components/display/index.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  PRIORITY_RANK,
  INTERPRETATION_SORT_ORDER,
  RESULT_STATUS_SORT_ORDER,
  VALUE_KIND_ORDER,
} from "../model/index.js";
import type { ResultRow } from "../model/types.js";

const LINK =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const withheld = (
  <span className="text-sm text-fg-subtle">Reference range not displayed</span>
);
const dash = <span className="text-fg-subtle">—</span>;

const lex = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Cross-kind value sort: explicit kind order, then numeric numerically, else lexically. */
const valueSort = (a: Row<ResultRow>, b: Row<ResultRow>) => {
  const ka = VALUE_KIND_ORDER.indexOf(a.original.valueKind);
  const kb = VALUE_KIND_ORDER.indexOf(b.original.valueKind);
  if (ka !== kb) return ka - kb;
  if (a.original.numericValue !== null && b.original.numericValue !== null)
    return a.original.numericValue - b.original.numericValue; // numeric, never coerced
  return lex(String(a.original.value.value), String(b.original.value.value));
};

const interpretationSort = (a: Row<ResultRow>, b: Row<ResultRow>) =>
  INTERPRETATION_SORT_ORDER.indexOf(a.original.interpretation) -
  INTERPRETATION_SORT_ORDER.indexOf(b.original.interpretation);

const statusSort = (a: Row<ResultRow>, b: Row<ResultRow>) =>
  RESULT_STATUS_SORT_ORDER.indexOf(a.original.status) -
  RESULT_STATUS_SORT_ORDER.indexOf(b.original.status);

const prioritySort = (a: Row<ResultRow>, b: Row<ResultRow>) =>
  PRIORITY_RANK[a.original.priority] - PRIORITY_RANK[b.original.priority];

const timingSort = (a: Row<ResultRow>, b: Row<ResultRow>) => {
  const ea = a.original.enteredAt
    ? toEpochMinutes(a.original.enteredAt)
    : Number.POSITIVE_INFINITY;
  const eb = b.original.enteredAt
    ? toEpochMinutes(b.original.enteredAt)
    : Number.POSITIVE_INFINITY;
  return ea - eb;
};

/**
 * Columns for the Results Registry. Cells compose shared status/display
 * primitives — including `LaboratoryValue`, which renders the stored fictional
 * `ResultValue`. The Interpretation column uses the stored `ResultInterpretation`
 * with a non-color glyph; nothing is derived from the value. Reference context
 * shows a stored, demographically-neutral range or an explicit
 * "Reference range not displayed". The Specimen/Order/Work-item links navigate to
 * existing detail routes; the Result id is not yet a link (its detail route does
 * not exist). Rows are non-clickable; there are no workflow/mutation controls, row
 * menus, checkboxes, or batch selection. Only fictional display fields — no patient
 * contact/DOB/sex/MRN and no staff contact/bio.
 */
export const resultColumns: ColumnDef<ResultRow>[] = [
  {
    id: "result",
    accessorFn: (row) => row.testCode,
    header: "Result",
    enableHiding: false, // pinned
    sortingFn: (a, b) =>
      lex(a.original.testCode, b.original.testCode) ||
      lex(a.original.resultId, b.original.resultId),
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="flex items-center gap-2">
          <EntityIdentifier value={row.original.testCode} size="sm" />
          <span className="truncate text-fg">{row.original.testName}</span>
        </span>
        <Link
          to={`/results/items/${row.original.workItemId}`}
          className={`${LINK} w-fit`}
          aria-label={`Open result workbench for ${row.original.testCode} ${row.original.testName}`}
        >
          <EntityIdentifier value={row.original.resultId} size="sm" />
        </Link>
      </span>
    ),
    meta: { visibilityLabel: "Result", minWidth: "14rem" },
  },
  {
    id: "value",
    accessorFn: (row) => row.valueKind,
    header: "Value",
    enableHiding: false, // pinned
    sortingFn: valueSort,
    cell: ({ row }) => (
      <LaboratoryValue
        value={row.original.value}
        unit={row.original.valueUnit ?? undefined}
        size="sm"
      />
    ),
    meta: { visibilityLabel: "Value", minWidth: "12rem" },
  },
  {
    id: "interpretation",
    accessorFn: (row) => row.interpretation,
    header: "Interpretation",
    enableHiding: false, // pinned
    sortingFn: interpretationSort,
    cell: ({ row }) => (
      <ResultInterpretationBadge interpretation={row.original.interpretation} />
    ),
    meta: { visibilityLabel: "Interpretation", minWidth: "9rem" },
  },
  {
    id: "status",
    accessorFn: (row) => row.status,
    header: "Workflow status",
    enableHiding: false, // pinned
    sortingFn: statusSort,
    cell: ({ row }) => (
      <WorkflowStatusBadge workflow="result" status={row.original.status} />
    ),
    meta: { visibilityLabel: "Workflow status" },
  },
  {
    id: "specimen",
    accessorFn: (row) => row.accessionNumber,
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
    id: "order",
    accessorFn: (row) => row.orderNumber,
    header: "Order",
    sortingFn: prioritySort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-1">
        <Link
          to={`/orders/${row.original.orderId}`}
          className={LINK}
          aria-label={`View order ${row.original.orderNumber}`}
        >
          <EntityIdentifier value={row.original.orderNumber} size="sm" />
        </Link>
        <PriorityBadge priority={row.original.priority} />
        <Link
          to={`/results/reports/${row.original.orderId}`}
          className={`${LINK} text-xs text-fg-subtle`}
          aria-label={`Report preview for order ${row.original.orderNumber}`}
        >
          Report preview
        </Link>
      </span>
    ),
    meta: { visibilityLabel: "Order", minWidth: "10rem" },
  },
  {
    id: "patient",
    accessorFn: (row) => row.patientDisplayName,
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
    id: "department",
    accessorFn: (row) => row.departmentName,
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
    id: "workItem",
    accessorFn: (row) => row.workItemId,
    header: "Work item",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-1">
        <Link
          to={`/work-queues/items/${row.original.workItemId}`}
          className={`${LINK} text-fg`}
          aria-label={`View work item ${row.original.workItemId}`}
        >
          <EntityIdentifier value={row.original.workItemId} size="sm" />
        </Link>
        <WorkflowStatusBadge
          workflow="workItem"
          status={row.original.workItemStatus}
          size="sm"
        />
      </span>
    ),
    meta: { visibilityLabel: "Work item", minWidth: "11rem" },
  },
  {
    id: "reference",
    accessorFn: (row) => row.referenceRangeDisplay ?? "",
    header: "Reference context",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.referenceRangeDisplay ? (
        <span className="text-sm text-fg">
          {row.original.referenceRangeDisplay}
        </span>
      ) : (
        withheld
      ),
    meta: { visibilityLabel: "Reference context", minWidth: "12rem" },
  },
  {
    id: "timing",
    accessorFn: (row) => row.enteredAt ?? "",
    header: "Timing",
    sortingFn: timingSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        {row.original.enteredAt ? (
          <span className="text-xs text-fg-subtle">
            Entered{" "}
            <DateTimeText
              value={row.original.enteredAt}
              mode="datetime"
              size="sm"
            />
          </span>
        ) : (
          dash
        )}
        {row.original.releasedAt ? (
          <span className="text-xs text-fg-subtle">
            Released{" "}
            <DateTimeText
              value={row.original.releasedAt}
              mode="datetime"
              size="sm"
            />
          </span>
        ) : row.original.verifiedAt ? (
          <span className="text-xs text-fg-subtle">
            Verified{" "}
            <DateTimeText
              value={row.original.verifiedAt}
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

/** Restrained default visibility — Patient/Department available on demand. */
export const RESULT_COLUMNS_INITIAL_VISIBILITY = {
  patient: false,
  department: false,
} as const;
