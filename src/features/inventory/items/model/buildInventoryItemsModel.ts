/**
 * Pure builder for the Reagents & Supplies Browser model. Deterministic, read-only,
 * no mutation, no wall clock, no purchasing/stock logic. **Item and lot statuses are
 * copied from storage — never derived** from quantity, reorder level, dates, one
 * another, or the number of lots. Quantity and reorder level are surfaced
 * independently; lot expiry/received/opened dates are stored values shown as-is
 * (never compared to the current time, never turned into an expired/expiring/
 * days-remaining conclusion). A broken required relationship (facility, organization)
 * raises a controlled `InventoryItemsModelError`; department is optional (central
 * stock). An empty source yields a valid empty model.
 */
import {
  INVENTORY_STATUS_METADATA,
  type InventoryStatus,
} from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  isInventoryAttentionStatus,
  inventoryStatusRank,
  INVENTORY_STATUS_ORDER,
  INVENTORY_CATEGORY_LABELS,
} from "../../shared/index.js";
import {
  InventoryItemsModelError,
  type InventoryItemLotView,
  type InventoryItemsModel,
  type InventoryItemRow,
  type InventoryItemsSource,
  type LotStatusCount,
} from "./types.js";

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

export function buildInventoryItemsModel(
  source: InventoryItemsSource,
): InventoryItemsModel {
  const { organization } = source;
  if (!organization)
    throw new InventoryItemsModelError("organization metadata is missing.");

  const departmentsById = indexById(source.departments);
  const facilitiesById = indexById(source.facilities);
  const lotsById = indexById(source.reagentLots);

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new InventoryItemsModelError(`${what} not found for item ${id}.`);
    return value;
  };

  const items: InventoryItemRow[] = source.inventoryItems.map((item) => {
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

    // Resolve + present the item's stored reagent lots (stored fields only).
    const storedLots = item.reagentLotIds
      .map((id) => lotsById.get(id))
      .filter((l): l is NonNullable<typeof l> => l !== undefined);

    const lots: InventoryItemLotView[] = [...storedLots]
      .map((l) => {
        const meta = INVENTORY_STATUS_METADATA[l.status];
        return {
          lotId: l.id,
          lotNumber: l.lotNumber,
          manufacturer: l.manufacturer,
          status: l.status,
          statusLabel: meta.label,
          statusTone: meta.tone,
          quantityRemaining: l.quantityRemaining,
          unit: item.unitOfMeasure,
          receivedAt: l.receivedAt,
          openedAt: l.openedAt ?? null,
          expiresAt: l.expiresAt,
          quarantinedReason: l.quarantinedReason ?? null,
        };
      })
      // Canonical stored lot status → stored expiry date → stable lot id.
      .sort((a, b) => {
        const sr =
          inventoryStatusRank(a.status) - inventoryStatusRank(b.status);
        if (sr !== 0) return sr;
        const ea = toEpochMinutes(a.expiresAt) - toEpochMinutes(b.expiresAt);
        if (ea !== 0) return ea;
        return a.lotId < b.lotId ? -1 : 1;
      });

    const lotStatusDistribution: LotStatusCount[] = INVENTORY_STATUS_ORDER.map(
      (status) => ({
        status,
        label: INVENTORY_STATUS_METADATA[status].label,
        tone: INVENTORY_STATUS_METADATA[status].tone,
        count: lots.filter((l) => l.status === status).length,
      }),
    ).filter((s) => s.count > 0);

    const manufacturers = [...new Set(lots.map((l) => l.manufacturer))];

    const earliestExpiresAt =
      lots.length > 0
        ? [...lots]
            .map((l) => l.expiresAt)
            .sort((a, b) => toEpochMinutes(a) - toEpochMinutes(b))[0]!
        : null;

    const receivedOrOpened = lots.flatMap((l) =>
      l.openedAt ? [l.receivedAt, l.openedAt] : [l.receivedAt],
    );
    const latestReceivedOrOpenedAt =
      receivedOrOpened.length > 0
        ? receivedOrOpened.sort(
            (a, b) => toEpochMinutes(b) - toEpochMinutes(a),
          )[0]!
        : null;

    const searchText = [
      item.id,
      item.name,
      item.code,
      INVENTORY_CATEGORY_LABELS[item.category],
      item.storageLocation,
      department?.name,
      department?.code,
      facility.name,
      facility.code,
      ...lots.map((l) => l.lotNumber),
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
      categoryLabel: INVENTORY_CATEGORY_LABELS[item.category] ?? item.category,
      status: item.status,
      statusLabel: statusMeta.label,
      statusTone: statusMeta.tone,
      isAttention: isInventoryAttentionStatus(item.status),
      quantityOnHand: item.quantityOnHand,
      reorderLevel: item.reorderLevel,
      unitOfMeasure: item.unitOfMeasure,
      facilityName: facility.name,
      facilityCode: facility.code,
      departmentId: department ? department.id : null,
      departmentName: department ? department.name : null,
      departmentCode: department ? department.code : null,
      storageLocation: item.storageLocation ?? null,
      lotCount: lots.length,
      lotStatusDistribution,
      manufacturers,
      manufacturerLabel:
        manufacturers.length > 0 ? manufacturers.join(", ") : null,
      earliestExpiresAt,
      latestReceivedOrOpenedAt,
      lots,
      searchText,
    };
  });

  // Default order: (1) attention first, (2) canonical status order, (3) name,
  // (4) stable id. This is a DISPLAY ordering, not a purchasing prioritization.
  const statusIndex = (s: InventoryStatus) => inventoryStatusRank(s);
  const ordered = [...items].sort((a, b) => {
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

  return {
    items: ordered,
    categories: optionsFrom(
      ordered.map((r) => r.category),
      (id) => INVENTORY_CATEGORY_LABELS[id] ?? id,
    ),
    departments: optionsFrom(
      ordered.flatMap((r) => (r.departmentId ? [r.departmentId] : [])),
      (id) => ordered.find((r) => r.departmentId === id)?.departmentName ?? id,
    ),
    meta: {
      organizationName: organization.name,
      facilityName: source.facilities[0]?.name ?? "",
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}
