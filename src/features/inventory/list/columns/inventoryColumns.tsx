import type { ColumnDef, Row } from "../../../../components/data/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { INVENTORY_STATUS_VALUES } from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { InventoryListRow } from "../model/types.js";

const lex = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byId = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) =>
  lex(a.original.itemId, b.original.itemId);

const nameSort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) =>
  lex(a.original.name, b.original.name) || byId(a, b);
const categorySort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) =>
  lex(a.original.categoryLabel, b.original.categoryLabel) || byId(a, b);
const statusSort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) => {
  const d =
    INVENTORY_STATUS_VALUES.indexOf(a.original.status) -
    INVENTORY_STATUS_VALUES.indexOf(b.original.status);
  return d !== 0 ? d : byId(a, b);
};
const quantitySort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) =>
  a.original.quantityOnHand - b.original.quantityOnHand || byId(a, b);
const departmentSort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) =>
  lex(a.original.departmentName ?? "￿", b.original.departmentName ?? "￿") ||
  byId(a, b);
const supplierSort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) =>
  lex(a.original.manufacturers[0] ?? "￿", b.original.manufacturers[0] ?? "￿") ||
  byId(a, b);
const lotSort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) =>
  a.original.lotCount - b.original.lotCount || byId(a, b);
/** Expiration sort: stored earliest-lot epoch; missing pushed last; id tie-break. */
const expirySort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) => {
  const va = a.original.nearestExpiresAt
    ? toEpochMinutes(a.original.nearestExpiresAt)
    : Number.POSITIVE_INFINITY;
  const vb = b.original.nearestExpiresAt
    ? toEpochMinutes(b.original.nearestExpiresAt)
    : Number.POSITIVE_INFINITY;
  return va !== vb ? va - vb : byId(a, b);
};
const receivedSort = (a: Row<InventoryListRow>, b: Row<InventoryListRow>) => {
  const va = a.original.latestReceivedOrOpenedAt
    ? toEpochMinutes(a.original.latestReceivedOrOpenedAt)
    : Number.NEGATIVE_INFINITY;
  const vb = b.original.latestReceivedOrOpenedAt
    ? toEpochMinutes(b.original.latestReceivedOrOpenedAt)
    : Number.NEGATIVE_INFINITY;
  return va !== vb ? va - vb : byId(a, b);
};

/**
 * Columns for the Inventory Registry. Cells compose shared status/display
 * primitives. **Everything shown is stored data** — the item status uses the
 * canonical badge; quantity and reorder level are shown independently (never
 * subtracted or turned into a below-reorder flag); the nearest expiration is the
 * stored earliest-lot date (never an expired/expiring conclusion); lot counts +
 * statuses come from stored relationships. The item id/name is **not** a link (its
 * detail route is not built yet). Rows are non-clickable; there are no action/menu/
 * checkbox columns and no reorder/receive/adjust/transfer/discard/quarantine/scan
 * controls. No patient/order/specimen/work/result data.
 */
export const inventoryColumns: ColumnDef<InventoryListRow>[] = [
  {
    id: "item",
    accessorFn: (row) => row.name,
    header: "Inventory item",
    enableHiding: false, // pinned
    sortingFn: nameSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-fg">{row.original.name}</span>
        <span className="flex items-center gap-2">
          <EntityIdentifier value={row.original.code} size="sm" />
          <EntityIdentifier value={row.original.itemId} size="sm" />
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Inventory item", minWidth: "13rem" },
  },
  {
    id: "category",
    accessorFn: (row) => row.categoryLabel,
    header: "Category",
    sortingFn: categorySort,
    cell: ({ row }) => (
      <span className="text-fg">{row.original.categoryLabel}</span>
    ),
    meta: { visibilityLabel: "Category", minWidth: "8rem" },
  },
  {
    id: "status",
    accessorFn: (row) => row.status,
    header: "Status",
    enableHiding: false, // pinned
    sortingFn: statusSort,
    cell: ({ row }) => (
      <WorkflowStatusBadge workflow="inventory" status={row.original.status} />
    ),
    meta: { visibilityLabel: "Status", minWidth: "9rem" },
  },
  {
    id: "quantity",
    accessorFn: (row) => row.quantityOnHand,
    header: "Quantity",
    sortingFn: quantitySort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="font-numeric tabular-nums text-fg">
          {row.original.quantityOnHand}
          <span className="text-fg-subtle"> {row.original.unitOfMeasure}</span>
        </span>
        <span className="text-xs text-fg-subtle">
          Reorder level {row.original.reorderLevel}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Quantity", align: "right", minWidth: "9rem" },
  },
  {
    id: "storage",
    accessorFn: (row) => row.departmentName ?? "",
    header: "Storage",
    sortingFn: departmentSort,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        {row.original.storageLocation ? (
          <span className="text-fg">{row.original.storageLocation}</span>
        ) : (
          <span className="text-fg-subtle">—</span>
        )}
        <span className="text-xs text-fg-subtle">
          {row.original.departmentName
            ? `${row.original.departmentName} · ${row.original.facilityName}`
            : row.original.facilityName}
        </span>
      </span>
    ),
    meta: { visibilityLabel: "Storage", minWidth: "12rem" },
  },
  {
    id: "supplier",
    accessorFn: (row) => row.manufacturers[0] ?? "",
    header: "Manufacturer",
    sortingFn: supplierSort,
    cell: ({ row }) =>
      row.original.manufacturerLabel ? (
        <span className="text-fg">{row.original.manufacturerLabel}</span>
      ) : (
        <span className="text-fg-subtle">—</span>
      ),
    meta: { visibilityLabel: "Manufacturer", minWidth: "11rem" },
  },
  {
    id: "lots",
    accessorFn: (row) => row.lotCount,
    header: "Reagent lots",
    sortingFn: lotSort,
    cell: ({ row }) =>
      row.original.lotCount === 0 ? (
        <span className="text-fg-subtle">No reagent lots</span>
      ) : (
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-numeric tabular-nums text-fg">
            {row.original.lotCount} lot
            {row.original.lotCount === 1 ? "" : "s"}
          </span>
          <span className="flex flex-wrap gap-1">
            {row.original.lotStatusDistribution.map((d) => (
              <span
                key={d.status}
                className="inline-flex items-center gap-1 text-xs text-fg-subtle"
              >
                <WorkflowStatusBadge
                  workflow="inventory"
                  status={d.status}
                  size="sm"
                />
                <span className="font-numeric tabular-nums">×{d.count}</span>
              </span>
            ))}
          </span>
        </span>
      ),
    meta: { visibilityLabel: "Reagent lots", minWidth: "13rem" },
  },
  {
    id: "expiration",
    accessorFn: (row) => row.nearestExpiresAt ?? "",
    header: "Nearest expiration",
    sortingFn: expirySort,
    cell: ({ row }) =>
      row.original.nearestExpiresAt ? (
        <DateTimeText
          value={row.original.nearestExpiresAt}
          mode="date"
          size="sm"
        />
      ) : (
        <span className="text-fg-subtle">Not recorded</span>
      ),
    meta: { visibilityLabel: "Nearest expiration", minWidth: "10rem" },
  },
  {
    id: "received",
    accessorFn: (row) => row.latestReceivedOrOpenedAt ?? "",
    header: "Latest received / opened",
    sortingFn: receivedSort,
    cell: ({ row }) =>
      row.original.latestReceivedOrOpenedAt ? (
        <DateTimeText
          value={row.original.latestReceivedOrOpenedAt}
          mode="date"
          size="sm"
        />
      ) : (
        <span className="text-fg-subtle">Not recorded</span>
      ),
    meta: { visibilityLabel: "Latest received / opened", minWidth: "11rem" },
  },
];

/** Restrained default visibility — Manufacturer / received hidden on demand. */
export const INVENTORY_COLUMNS_INITIAL_VISIBILITY = {
  supplier: false,
  received: false,
} as const;
