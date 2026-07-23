import { PackageSearch } from "lucide-react";
import { Badge, Tabs, TabPanel } from "../../../../components/ui/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import { InventoryItemOverview } from "./InventoryItemOverview.js";
import { InventoryItemLots } from "./InventoryItemLots.js";
import type { InventoryItemRow, InventoryItemTab } from "../model/types.js";

export interface SelectedInventoryItemProps {
  item: InventoryItemRow | null;
  activeTab: InventoryItemTab;
  onTabChange: (tab: InventoryItemTab) => void;
  onViewLots: () => void;
}

/**
 * The right-hand detail panel for the selected inventory item, with two URL-driven
 * tabs (Overview / Reagent lots). When nothing is selected, a restrained prompt is
 * shown. Read-only — no inventory action of any kind.
 */
export function SelectedInventoryItem({
  item,
  activeTab,
  onTabChange,
  onViewLots,
}: SelectedInventoryItemProps) {
  if (!item)
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border bg-surface p-8 text-center">
        <PackageSearch className="size-6 text-fg-subtle" aria-hidden="true" />
        <p className="text-sm font-medium text-fg">
          Select an item to view its details
        </p>
        <p className="text-sm text-fg-muted">
          Choose a reagent or supply from the list to see its stored quantity,
          storage, and reagent-lot context.
        </p>
      </div>
    );

  const tabs = [
    { value: "overview" as const, label: "Overview" },
    {
      value: "lots" as const,
      label: "Reagent lots",
      badge: String(item.lotCount),
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-2 rounded-card border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-fg">{item.name}</h2>
          <WorkflowStatusBadge workflow="inventory" status={item.status} />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-subtle">
          <EntityIdentifier value={item.code} size="sm" />
          <EntityIdentifier value={item.itemId} size="sm" />
          <span aria-hidden="true">·</span>
          <span>{item.categoryLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{item.departmentName ?? "Central stock"}</span>
          <Badge tone="brand" withDot>
            Fictional demonstration data
          </Badge>
        </div>
      </div>

      <Tabs
        idBase="inventory-item"
        label="Inventory item detail sections"
        tabs={tabs}
        value={activeTab}
        onValueChange={onTabChange}
      />

      <TabPanel
        idBase="inventory-item"
        value="overview"
        active={activeTab === "overview"}
      >
        <InventoryItemOverview item={item} onViewLots={onViewLots} />
      </TabPanel>
      <TabPanel
        idBase="inventory-item"
        value="lots"
        active={activeTab === "lots"}
      >
        <InventoryItemLots item={item} />
      </TabPanel>
    </div>
  );
}
