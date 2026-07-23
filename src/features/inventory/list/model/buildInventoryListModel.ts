/**
 * Pure builder for the Inventory Registry model. Deterministic, read-only, no
 * mutation, no wall clock, no purchasing/stock logic. **Item status is copied from
 * storage — never derived** from quantity, reorder level, lot expiry, lot status,
 * the wall clock, or the number of lots. Quantity and reorder level are surfaced
 * independently (never subtracted, thresholded, or turned into a reorder amount).
 * The nearest expiration is the **stored** earliest lot `expiresAt` date — shown as
 * a date, never an expired/expiring urgency conclusion (and never compared to the
 * current time). A broken required relationship (facility, organization) raises a
 * controlled `InventoryListModelError`; an empty source yields a valid empty model.
 */
import {
  INVENTORY_STATUS_METADATA,
  type InventoryStatus,
} from "../../../../domain/definitions.js";
import type { InventoryCategory } from "../../../../domain/index.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  InventoryListModelError,
  INVENTORY_ATTENTION_STATUSES,
  type InventoryListModel,
  type InventoryListRow,
  type InventoryListSource,
  type LotStatusCount,
} from "./types.js";

const ATTENTION_SET = new Set<InventoryStatus>(INVENTORY_ATTENTION_STATUSES);

/** Buyer-readable labels for stored inventory categories (display text only). */
const CATEGORY_LABELS: Record<InventoryCategory, string> = {
  reagent: "Reagent",
  consumable: "Consumable",
  control: "Control",
  calibrator: "Calibrator",
};

/** Canonical inventory status display order (for sorting only). */
const STATUS_ORDER: readonly InventoryStatus[] = [
  "in-stock",
  "low-stock",
  "expiring",
  "expired",
  "out-of-stock",
  "quarantined",
];

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

export function buildInventoryListModel(
  source: InventoryListSource,
): InventoryListModel {
  const { organization } = source;
  if (!organization)
    throw new InventoryListModelError("organization metadata is missing.");

  const departmentsById = indexById(source.departments);
  const facilitiesById = indexById(source.facilities);
  const lotsById = indexById(source.reagentLots);

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new InventoryListModelError(`${what} not found for item ${id}.`);
    return value;
  };

  const rows: InventoryListRow[] = source.inventoryItems.map((item) => {
    const facility = req(
      facilitiesById.get(item.facilityId),
      "facility",
      item.id,
    );
    // Department is OPTIONAL on an inventory item (facility-level central stock).
    const department = item.departmentId
      ? req(departmentsById.get(item.departmentId), "department", item.id)
      : null;
    const statusMeta = INVENTORY_STATUS_METADATA[item.status];

    // Resolve the item's stored reagent lots (order preserved from stored ids).
    const lots = item.reagentLotIds
      .map((id) => lotsById.get(id))
      .filter((l): l is NonNullable<typeof l> => l !== undefined);

    // Lot status distribution (stored statuses only).
    const lotStatusDistribution: LotStatusCount[] = STATUS_ORDER.map(
      (status) => ({
        status,
        label: INVENTORY_STATUS_METADATA[status].label,
        tone: INVENTORY_STATUS_METADATA[status].tone,
        count: lots.filter((l) => l.status === status).length,
      }),
    ).filter((s) => s.count > 0);

    const lotAttentionCount = lots.filter((l) =>
      ATTENTION_SET.has(l.status),
    ).length;

    // Nearest stored expiration = earliest lot `expiresAt` (a stored date).
    const nearestExpiresAt =
      lots.length > 0
        ? lots
            .map((l) => l.expiresAt)
            .sort((a, b) => toEpochMinutes(a) - toEpochMinutes(b))[0]!
        : null;

    // Latest stored received/opened date across the item's lots.
    const receivedOrOpened = lots.flatMap((l) =>
      l.openedAt ? [l.receivedAt, l.openedAt] : [l.receivedAt],
    );
    const latestReceivedOrOpenedAt =
      receivedOrOpened.length > 0
        ? receivedOrOpened.sort(
            (a, b) => toEpochMinutes(b) - toEpochMinutes(a),
          )[0]!
        : null;

    // Distinct stored manufacturers of the item's lots (stable, first-seen order).
    const manufacturers = [...new Set(lots.map((l) => l.manufacturer))];

    const searchText = [
      item.id,
      item.name,
      item.code,
      CATEGORY_LABELS[item.category],
      item.storageLocation,
      department?.name,
      department?.code,
      facility.name,
      facility.code,
      ...manufacturers,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return {
      itemId: item.id,
      name: item.name,
      code: item.code,
      category: item.category,
      categoryLabel: CATEGORY_LABELS[item.category] ?? item.category,
      status: item.status,
      statusLabel: statusMeta.label,
      statusTone: statusMeta.tone,
      isAttention: ATTENTION_SET.has(item.status),
      quantityOnHand: item.quantityOnHand,
      reorderLevel: item.reorderLevel,
      unitOfMeasure: item.unitOfMeasure,
      facilityId: facility.id,
      facilityName: facility.name,
      facilityCode: facility.code,
      departmentId: department ? department.id : null,
      departmentName: department ? department.name : null,
      departmentCode: department ? department.code : null,
      storageLocation: item.storageLocation ?? null,
      manufacturers,
      manufacturerLabel:
        manufacturers.length > 0 ? manufacturers.join(", ") : null,
      lotCount: lots.length,
      lotStatusDistribution,
      lotAttentionCount,
      nearestExpiresAt,
      latestReceivedOrOpenedAt,
      searchText,
    };
  });

  // Default order: (1) attention first, (2) canonical status order, (3) name,
  // (4) stable id. This is a DISPLAY ordering, not a purchasing prioritization.
  const statusIndex = (s: InventoryStatus) => STATUS_ORDER.indexOf(s);
  const ordered = [...rows].sort((a, b) => {
    if (a.isAttention !== b.isAttention) return a.isAttention ? -1 : 1;
    const si = statusIndex(a.status) - statusIndex(b.status);
    if (si !== 0) return si;
    if (a.name !== b.name) return a.name < b.name ? -1 : 1;
    return a.itemId < b.itemId ? -1 : 1;
  });

  const optionsFrom = (
    values: Iterable<string>,
    labelOf?: (id: string) => string,
  ) => {
    const seen = new Set<string>();
    const out: { id: string; label: string }[] = [];
    for (const v of values)
      if (v && !seen.has(v)) {
        seen.add(v);
        out.push({ id: v, label: labelOf ? labelOf(v) : v });
      }
    return out.sort((a, b) => (a.label < b.label ? -1 : 1));
  };

  const categoryOptions = optionsFrom(
    ordered.map((r) => r.category),
    (id) => CATEGORY_LABELS[id as InventoryCategory] ?? id,
  );
  const departmentOptions = optionsFrom(
    ordered.flatMap((r) => (r.departmentId ? [r.departmentId] : [])),
    (id) => ordered.find((r) => r.departmentId === id)?.departmentName ?? id,
  );
  const facilityOptions = optionsFrom(
    ordered.map((r) => r.facilityId),
    (id) => ordered.find((r) => r.facilityId === id)?.facilityName ?? id,
  );
  const manufacturerOptions = optionsFrom(
    ordered.flatMap((r) => r.manufacturers),
  );

  return {
    rows: ordered,
    categories: categoryOptions,
    departments: departmentOptions,
    facilities: facilityOptions,
    manufacturers: manufacturerOptions,
    meta: {
      organizationName: organization.name,
      facilityName: source.facilities[0]?.name ?? "",
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}
