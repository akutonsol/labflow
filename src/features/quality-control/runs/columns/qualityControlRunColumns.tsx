import { Link } from "react-router-dom";
import type { ColumnDef, Row } from "../../../../components/data/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { QUALITY_CONTROL_STATUS_VALUES } from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { QcRunListRow } from "../model/types.js";

const LINK =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const dash = <span className="text-fg-subtle">—</span>;
const notRecorded = <span className="text-fg-subtle">Not recorded</span>;

const lex = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byRunId = (a: Row<QcRunListRow>, b: Row<QcRunListRow>) =>
  lex(a.original.runId, b.original.runId);

/** Test sort: by stored code, then name; missing test sorts last; run-id tie-break. */
const testSort = (a: Row<QcRunListRow>, b: Row<QcRunListRow>) => {
  const ka = a.original.testCode ?? a.original.testName ?? "￿";
  const kb = b.original.testCode ?? b.original.testName ?? "￿";
  return lex(ka, kb) || byRunId(a, b);
};

/** Observed value sort: numeric; missing pushed last (predictable); run-id tie-break. */
const observedSort = (a: Row<QcRunListRow>, b: Row<QcRunListRow>) => {
  const va = a.original.observedValue ?? Number.POSITIVE_INFINITY;
  const vb = b.original.observedValue ?? Number.POSITIVE_INFINITY;
  if (va !== vb) return va - vb; // numeric, never coerced from a string
  return byRunId(a, b);
};

/** Status sort: canonical lifecycle order (not a severity ranking); run-id tie-break. */
const statusSort = (a: Row<QcRunListRow>, b: Row<QcRunListRow>) => {
  const d =
    QUALITY_CONTROL_STATUS_VALUES.indexOf(a.original.status) -
    QUALITY_CONTROL_STATUS_VALUES.indexOf(b.original.status);
  return d !== 0 ? d : byRunId(a, b);
};

const lotSort = (a: Row<QcRunListRow>, b: Row<QcRunListRow>) =>
  lex(a.original.lotNumber, b.original.lotNumber) || byRunId(a, b);
const equipmentSort = (a: Row<QcRunListRow>, b: Row<QcRunListRow>) =>
  lex(a.original.equipmentName, b.original.equipmentName) || byRunId(a, b);
const departmentSort = (a: Row<QcRunListRow>, b: Row<QcRunListRow>) =>
  lex(a.original.departmentName, b.original.departmentName) || byRunId(a, b);

/** Timing sort: stored timestamp parsed to epoch (never the formatted string). */
const timingSort = (a: Row<QcRunListRow>, b: Row<QcRunListRow>) => {
  const d =
    toEpochMinutes(a.original.timestamp) - toEpochMinutes(b.original.timestamp);
  return d !== 0 ? d : byRunId(a, b);
};

/**
 * Columns for the QC Runs Registry. Cells compose shared status/display
 * primitives. **Everything shown is stored data** — the QC status uses the
 * canonical badge, the observed value + target text are copied verbatim (the
 * target is never parsed into numeric bounds), and lot/equipment statuses are the
 * stored workflow states. The run id is **not** a link (its detail route,
 * `/quality-control/runs/:qcRunId`, is not built yet — no broken identifiers).
 * Rows are non-clickable; there are no workflow/mutation controls, row menus,
 * checkboxes, or batch selection. No patient/order/specimen/result/work-item data.
 */
export const qualityControlRunColumns: ColumnDef<QcRunListRow>[] = [
  {
    id: "run",
    accessorFn: (row) => row.runId,
    header: "QC run",
    enableHiding: false, // pinned
    sortingFn: byRunId,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <Link
          to={`/quality-control/runs/${row.original.runId}`}
          className={`${LINK} w-fit text-fg`}
          aria-label={`View QC run ${row.original.runId} detail`}
        >
          <EntityIdentifier value={row.original.runId} size="sm" />
        </Link>
        {row.original.isAttention ? (
          <span className="text-xs text-fg-subtle">Needs attention</span>
        ) : null}
      </span>
    ),
    meta: { visibilityLabel: "QC run", minWidth: "9rem" },
  },
  {
    id: "test",
    accessorFn: (row) => row.testCode ?? "",
    header: "Test",
    sortingFn: testSort,
    cell: ({ row }) =>
      row.original.testCode || row.original.testName ? (
        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-2">
            {row.original.testCode ? (
              <EntityIdentifier value={row.original.testCode} size="sm" />
            ) : null}
            <span className="truncate text-fg">
              {row.original.testName ?? ""}
            </span>
          </span>
          {row.original.unit ? (
            <span className="text-xs text-fg-subtle">
              Unit {row.original.unit}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="text-fg-subtle">Test not specified</span>
      ),
    meta: { visibilityLabel: "Test", minWidth: "12rem" },
  },
  {
    id: "observed",
    accessorFn: (row) => row.observedValue ?? "",
    header: "Observed value",
    sortingFn: observedSort,
    cell: ({ row }) =>
      row.original.observedValue !== null ? (
        <span className="font-numeric tabular-nums text-fg">
          {row.original.observedValue}
          {row.original.unit ? (
            <span className="text-fg-subtle"> {row.original.unit}</span>
          ) : null}
        </span>
      ) : (
        notRecorded
      ),
    meta: {
      visibilityLabel: "Observed value",
      align: "right",
      minWidth: "8rem",
    },
  },
  {
    id: "target",
    accessorFn: (row) => row.targetDisplay,
    header: "Target context",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.targetDisplay ? (
        <span className="text-sm text-fg-muted">
          {row.original.targetDisplay}
        </span>
      ) : (
        notRecorded
      ),
    meta: { visibilityLabel: "Target context", minWidth: "10rem" },
  },
  {
    id: "status",
    accessorFn: (row) => row.status,
    header: "Status",
    enableHiding: false, // pinned
    sortingFn: statusSort,
    cell: ({ row }) => (
      <WorkflowStatusBadge
        workflow="qualityControl"
        status={row.original.status}
      />
    ),
    meta: { visibilityLabel: "Status", minWidth: "8rem" },
  },
  {
    id: "lot",
    accessorFn: (row) => row.lotNumber,
    header: "Control lot",
    sortingFn: lotSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex min-w-0 flex-col">
          <span className="text-fg">{row.original.lotNumber}</span>
          <span className="text-xs text-fg-subtle">{row.original.lotName}</span>
        </span>
        <WorkflowStatusBadge
          workflow="inventory"
          status={row.original.lotStatus}
          size="sm"
        />
        <span className="text-xs text-fg-subtle">
          Expires{" "}
          <DateTimeText
            value={row.original.lotExpiresAt}
            mode="date"
            size="sm"
          />
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Control lot", minWidth: "12rem" },
  },
  {
    id: "equipment",
    accessorFn: (row) => row.equipmentName,
    header: "Equipment",
    sortingFn: equipmentSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-fg">{row.original.equipmentName}</span>
        <WorkflowStatusBadge
          workflow="equipment"
          status={row.original.equipmentStatus}
          size="sm"
        />
      </span>
    ),
    meta: { visibilityLabel: "Equipment", minWidth: "11rem" },
  },
  {
    id: "department",
    accessorFn: (row) => row.departmentName,
    header: "Department",
    sortingFn: departmentSort,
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
    id: "review",
    accessorFn: (row) => row.warningText ?? "",
    header: "Warning / review",
    enableSorting: false,
    cell: ({ row }) => {
      const { warningText, reviewedAt, reviewerName, reviewerRole } =
        row.original;
      if (!warningText && !reviewedAt && !reviewerName) return dash;
      return (
        <span className="flex min-w-0 flex-col gap-0.5">
          {warningText ? (
            <span className="text-sm text-fg">{warningText}</span>
          ) : null}
          {reviewerName ? (
            <span className="text-xs text-fg-subtle">
              Reviewed by {reviewerName}
              {reviewerRole ? ` (${reviewerRole})` : ""}
            </span>
          ) : null}
          {reviewedAt ? (
            <span className="text-xs text-fg-subtle">
              <DateTimeText value={reviewedAt} mode="datetime" size="sm" />
            </span>
          ) : null}
        </span>
      );
    },
    meta: { visibilityLabel: "Warning / review", minWidth: "14rem" },
  },
  {
    id: "timing",
    accessorFn: (row) => row.timestamp,
    header: "Timing",
    sortingFn: timingSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5 text-xs text-fg-subtle">
        <span>
          Scheduled{" "}
          <DateTimeText
            value={row.original.scheduledAt}
            mode="datetime"
            size="sm"
          />
        </span>
        {row.original.startedAt ? (
          <span>
            Started{" "}
            <DateTimeText
              value={row.original.startedAt}
              mode="datetime"
              size="sm"
            />
          </span>
        ) : null}
        {row.original.completedAt ? (
          <span>
            Completed{" "}
            <DateTimeText
              value={row.original.completedAt}
              mode="datetime"
              size="sm"
            />
          </span>
        ) : null}
      </span>
    ),
    meta: { visibilityLabel: "Timing", minWidth: "13rem" },
  },
];

/** Restrained default visibility — Department / Timing available on demand. */
export const QC_RUN_COLUMNS_INITIAL_VISIBILITY = {
  department: false,
  timing: false,
} as const;
