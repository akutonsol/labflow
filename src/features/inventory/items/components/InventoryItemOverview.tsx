import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import { DescriptionList, Button } from "../../../../components/ui/index.js";
import type { InventoryItemRow } from "../model/types.js";

export interface InventoryItemOverviewProps {
  item: InventoryItemRow;
  onViewLots: () => void;
}

/**
 * The Overview tab for a selected item: identity, quantity context, storage, and a
 * stored lot summary. Quantity, reorder level, and status are shown as **independent
 * stored facts** — the template never calculates replenishment, low-stock, or an
 * expiry conclusion; the earliest expiration is the stored earliest-lot date shown
 * as-is. The department renders "Central stock" when the item stores none.
 */
export function InventoryItemOverview({
  item,
  onViewLots,
}: InventoryItemOverviewProps) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-fg">Item identity</h3>
        <DescriptionList
          columns={2}
          items={[
            { term: "Name", children: item.name },
            { term: "Item code", children: item.code },
            { term: "Item id", children: item.itemId },
            { term: "Category", children: item.categoryLabel },
            {
              term: "Stored status",
              children: (
                <WorkflowStatusBadge
                  workflow="inventory"
                  status={item.status}
                />
              ),
            },
          ]}
        />
      </section>

      <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-fg">Quantity context</h3>
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Quantity on hand",
              children: (
                <span className="font-numeric tabular-nums text-fg">
                  {item.quantityOnHand}
                  <span className="text-fg-subtle"> {item.unitOfMeasure}</span>
                </span>
              ),
            },
            {
              term: "Reorder level (stored)",
              children: (
                <span className="font-numeric tabular-nums text-fg">
                  {item.reorderLevel}
                  <span className="text-fg-subtle"> {item.unitOfMeasure}</span>
                </span>
              ),
            },
          ]}
        />
        <p className="text-xs text-fg-subtle">
          Quantity, reorder level, and status are stored independently. This
          template does not calculate replenishment.
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-fg">Storage</h3>
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Storage location",
              children: item.storageLocation ?? "Not recorded",
            },
            {
              term: "Facility",
              children: `${item.facilityName} (${item.facilityCode})`,
            },
            {
              term: "Department",
              children: item.departmentName
                ? `${item.departmentName} (${item.departmentCode})`
                : "Central stock",
            },
          ]}
        />
      </section>

      <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-fg">Reagent-lot summary</h3>
          <Button variant="secondary" size="sm" onClick={onViewLots}>
            View reagent lots
          </Button>
        </div>
        {item.lotCount === 0 ? (
          <p className="text-sm text-fg-muted">
            No reagent lots are included for this fictional inventory item.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <DescriptionList
              columns={2}
              items={[
                { term: "Reagent lots", children: String(item.lotCount) },
                {
                  term: "Manufacturers",
                  children: item.manufacturerLabel ?? undefined,
                },
                {
                  term: "Earliest expiration (stored)",
                  children: item.earliestExpiresAt ? (
                    <DateTimeText
                      value={item.earliestExpiresAt}
                      mode="date"
                      size="sm"
                    />
                  ) : undefined,
                },
                {
                  term: "Latest received / opened (stored)",
                  children: item.latestReceivedOrOpenedAt ? (
                    <DateTimeText
                      value={item.latestReceivedOrOpenedAt}
                      mode="date"
                      size="sm"
                    />
                  ) : undefined,
                },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              {item.lotStatusDistribution.map((d) => (
                <span key={d.status} className="flex items-center gap-1.5">
                  <WorkflowStatusBadge
                    workflow="inventory"
                    status={d.status}
                    size="sm"
                  />
                  <span className="font-numeric tabular-nums text-xs text-fg-subtle">
                    ×{d.count}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
