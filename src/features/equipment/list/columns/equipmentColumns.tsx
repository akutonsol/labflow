import type { ColumnDef, Row } from "../../../../components/data/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { Badge } from "../../../../components/ui/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { Link } from "react-router-dom";
import {
  EQUIPMENT_STATUS_VALUES,
  type SemanticTone,
} from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { EquipmentListRow } from "../model/types.js";

const CELL_LINK =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Maintenance status tones are never `critical`; narrow for the generic Badge. */
type BadgeTone = Exclude<SemanticTone, "critical">;

const lex = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byId = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) =>
  lex(a.original.equipmentId, b.original.equipmentId);

const nameSort = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) =>
  lex(a.original.name, b.original.name) || byId(a, b);
const modelSort = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) =>
  lex(a.original.manufacturer, b.original.manufacturer) ||
  lex(a.original.model, b.original.model) ||
  byId(a, b);
const statusSort = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) => {
  const d =
    EQUIPMENT_STATUS_VALUES.indexOf(a.original.status) -
    EQUIPMENT_STATUS_VALUES.indexOf(b.original.status);
  return d !== 0 ? d : byId(a, b);
};
const departmentSort = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) =>
  lex(a.original.departmentName, b.original.departmentName) || byId(a, b);
const facilitySort = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) =>
  lex(a.original.facilityName, b.original.facilityName) || byId(a, b);

/** Maintenance sort: by record count, then latest stored date; id tie-break. */
const maintenanceSort = (
  a: Row<EquipmentListRow>,
  b: Row<EquipmentListRow>,
) => {
  const c =
    a.original.maintenance.recordCount - b.original.maintenance.recordCount;
  if (c !== 0) return c;
  const da = a.original.maintenance.latestDate
    ? toEpochMinutes(a.original.maintenance.latestDate)
    : Number.NEGATIVE_INFINITY;
  const db = b.original.maintenance.latestDate
    ? toEpochMinutes(b.original.maintenance.latestDate)
    : Number.NEGATIVE_INFINITY;
  return da !== db ? da - db : byId(a, b);
};
const qcSort = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) =>
  a.original.qcRunCount - b.original.qcRunCount || byId(a, b);
const workSort = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) =>
  a.original.workItemCount - b.original.workItemCount || byId(a, b);
/** Serviced-date sort: stored epoch; missing pushed last; id tie-break. */
const servicedSort = (a: Row<EquipmentListRow>, b: Row<EquipmentListRow>) => {
  const da = a.original.lastServicedAt
    ? toEpochMinutes(a.original.lastServicedAt)
    : Number.POSITIVE_INFINITY;
  const db = b.original.lastServicedAt
    ? toEpochMinutes(b.original.lastServicedAt)
    : Number.POSITIVE_INFINITY;
  return da !== db ? da - db : byId(a, b);
};

/**
 * Columns for the Equipment Registry. Cells compose shared status/display
 * primitives. **Everything shown is stored data** — the equipment status uses the
 * canonical badge; maintenance context shows the stored record count + the latest
 * stored maintenance type/status/date (a stored `overdue` status is shown verbatim,
 * never computed); QC/work counts come from stored relationships. The equipment id
 * is **not** a link (its detail route, `/equipment/:equipmentId`, is not built yet
 * — no broken identifiers). Rows are non-clickable; there are no control/action
 * columns, row menus, checkboxes, or batch selection. No patient/order/specimen/
 * result data, and no connect/restart/calibrate/service control.
 */
export const equipmentColumns: ColumnDef<EquipmentListRow>[] = [
  {
    id: "equipment",
    accessorFn: (row) => row.name,
    header: "Equipment",
    enableHiding: false, // pinned
    sortingFn: nameSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <Link
          to={`/equipment/${row.original.equipmentId}`}
          className={`${CELL_LINK} truncate text-fg`}
          aria-label={`View ${row.original.name} detail`}
        >
          {row.original.name}
        </Link>
        <EntityIdentifier value={row.original.equipmentId} size="sm" />
      </span>
    ),
    meta: { visibilityLabel: "Equipment", minWidth: "12rem" },
  },
  {
    id: "model",
    accessorFn: (row) => row.manufacturer,
    header: "Model",
    sortingFn: modelSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-fg">{row.original.model}</span>
        <span className="text-xs text-fg-subtle">
          {row.original.manufacturer}
        </span>
        <span className="text-xs text-fg-subtle">
          SN {row.original.serialNumber}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Model", minWidth: "12rem" },
  },
  {
    id: "status",
    accessorFn: (row) => row.status,
    header: "Status",
    enableHiding: false, // pinned
    sortingFn: statusSort,
    cell: ({ row }) => (
      <WorkflowStatusBadge workflow="equipment" status={row.original.status} />
    ),
    meta: { visibilityLabel: "Status", minWidth: "8rem" },
  },
  {
    id: "department",
    accessorFn: (row) => row.departmentName,
    header: "Department",
    sortingFn: departmentSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-fg">{row.original.departmentName}</span>
        <span className="text-xs text-fg-subtle">
          {row.original.departmentCode}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Department", minWidth: "10rem" },
  },
  {
    id: "facility",
    accessorFn: (row) => row.facilityName,
    header: "Facility",
    sortingFn: facilitySort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-fg">{row.original.facilityName}</span>
        <span className="text-xs text-fg-subtle">
          {row.original.facilityCode}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Facility", minWidth: "10rem" },
  },
  {
    id: "maintenance",
    accessorFn: (row) => row.maintenance.recordCount,
    header: "Maintenance context",
    sortingFn: maintenanceSort,
    cell: ({ row }) => {
      const m = row.original.maintenance;
      if (m.recordCount === 0)
        return <span className="text-fg-subtle">No maintenance records</span>;
      return (
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-xs text-fg-subtle">
            {m.recordCount} record{m.recordCount === 1 ? "" : "s"} · latest:
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-fg">{m.latestTypeLabel}</span>
            {m.latestStatusLabel && m.latestStatusTone ? (
              <Badge tone={m.latestStatusTone as BadgeTone} withDot>
                {m.latestStatusLabel}
              </Badge>
            ) : null}
          </span>
          {m.latestDate ? (
            <DateTimeText value={m.latestDate} mode="date" size="sm" />
          ) : null}
        </span>
      );
    },
    meta: { visibilityLabel: "Maintenance context", minWidth: "14rem" },
  },
  {
    id: "qc",
    accessorFn: (row) => row.qcRunCount,
    header: "QC context",
    sortingFn: qcSort,
    cell: ({ row }) =>
      row.original.qcRepresented ? (
        <span className="flex min-w-0 flex-col">
          <span className="font-numeric tabular-nums text-fg">
            {row.original.qcRunCount} QC run
            {row.original.qcRunCount === 1 ? "" : "s"}
          </span>
        </span>
      ) : (
        <span className="text-fg-subtle">Not in QC</span>
      ),
    meta: { visibilityLabel: "QC context", align: "right", minWidth: "8rem" },
  },
  {
    id: "work",
    accessorFn: (row) => row.workItemCount,
    header: "Work context",
    sortingFn: workSort,
    cell: ({ row }) =>
      row.original.workItemCount > 0 ? (
        <span className="flex min-w-0 flex-col">
          <span className="font-numeric tabular-nums text-fg">
            {row.original.workItemCount} work item
            {row.original.workItemCount === 1 ? "" : "s"}
          </span>
          <span className="text-xs text-fg-subtle">
            {row.original.activeWorkItemCount} active
          </span>
        </span>
      ) : (
        <span className="text-fg-subtle">No related work</span>
      ),
    meta: { visibilityLabel: "Work context", align: "right", minWidth: "9rem" },
  },
  {
    id: "serviced",
    accessorFn: (row) => row.lastServicedAt ?? "",
    header: "Last serviced",
    sortingFn: servicedSort,
    cell: ({ row }) =>
      row.original.lastServicedAt ? (
        <DateTimeText
          value={row.original.lastServicedAt}
          mode="date"
          size="sm"
        />
      ) : (
        <span className="text-fg-subtle">Not recorded</span>
      ),
    meta: { visibilityLabel: "Last serviced", minWidth: "9rem" },
  },
];

/** Restrained default visibility — Facility / Last serviced available on demand. */
export const EQUIPMENT_COLUMNS_INITIAL_VISIBILITY = {
  facility: false,
  serviced: false,
} as const;
