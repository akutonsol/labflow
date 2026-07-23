import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { InventoryItemFilters } from "./InventoryItemFilters.js";
import { InventoryItemBrowser } from "./InventoryItemBrowser.js";
import { SelectedInventoryItem } from "./SelectedInventoryItem.js";
import {
  buildDemoInventoryItemsModel,
  applyInventoryItemFilters,
  countActiveInventoryItemFilters,
  parseInventoryItemFilters,
  serializeInventoryItemFilters,
  parseSelectedItem,
  parseInventoryItemTab,
  summarizeActiveInventoryItemFilters,
  EMPTY_INVENTORY_ITEM_FILTERS,
  type InventoryItemFilters as Filters,
  type InventoryItemsModel,
  type InventoryItemTab,
} from "../model/index.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The filter params this screen owns (selection `item` + `tab` are preserved). */
const FILTER_PARAM_KEYS = [
  "q",
  "category",
  "status",
  "department",
  "lots",
] as const;

function InventoryItemsContent({ model }: { model: InventoryItemsModel }) {
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Inventory", href: "/inventory" },
    { label: "Reagents & supplies", current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();

  const valid = React.useMemo(
    () => ({
      categories: new Set(model.categories.map((c) => c.id)),
      departments: new Set(model.departments.map((d) => d.id)),
    }),
    [model],
  );
  const validItemIds = React.useMemo(
    () => new Set(model.items.map((i) => i.itemId)),
    [model.items],
  );

  const filters = React.useMemo(
    () => parseInventoryItemFilters(searchParams, valid),
    [searchParams, valid],
  );
  // Selection is resolved against the FULL model, so it survives filter changes.
  const selectedId = parseSelectedItem(searchParams.get("item"), validItemIds);
  const activeTab = parseInventoryItemTab(searchParams.get("tab"));

  const setFilters = React.useCallback(
    (next: Filters, opts?: { replace?: boolean }) => {
      const serialized = serializeInventoryItemFilters(next);
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          for (const key of FILTER_PARAM_KEYS) p.delete(key); // preserve item/tab/others
          for (const [k, v] of Object.entries(serialized)) p.set(k, v);
          return p;
        },
        { replace: opts?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const clearAll = React.useCallback(
    () => setFilters(EMPTY_INVENTORY_ITEM_FILTERS),
    [setFilters],
  );

  const selectItem = React.useCallback(
    (itemId: string) => {
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        p.set("item", itemId);
        return p;
      });
    },
    [setSearchParams],
  );

  const setTab = React.useCallback(
    (tab: InventoryItemTab) => {
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        if (tab === "overview")
          p.delete("tab"); // default omitted
        else p.set("tab", tab);
        return p;
      });
    },
    [setSearchParams],
  );

  const filteredItems = React.useMemo(
    () => applyInventoryItemFilters(model.items, filters),
    [model.items, filters],
  );
  const activeCount = countActiveInventoryItemFilters(filters);
  const selectedItem = model.items.find((i) => i.itemId === selectedId) ?? null;
  const departmentName = model.departments.find(
    (d) => d.id === filters.department,
  )?.label;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <Link to="/inventory" className={BACK_LINK}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Inventory
        </Link>
        <PageHeader
          eyebrow="Inventory"
          title="Reagents & supplies"
          description="Browse fictional laboratory supplies and their stored reagent-lot relationships."
          status={
            <Badge tone="brand" withDot>
              {model.meta.dataContextLabel}
            </Badge>
          }
          className="pb-0"
        />
      </div>

      <div
        role="note"
        className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-4"
      >
        <Info
          className="mt-0.5 size-4 shrink-0 text-fg-subtle"
          aria-hidden="true"
        />
        <p className="text-sm text-fg-muted">
          These records are fictional interface examples. LabFlow does not
          calculate stock needs, determine lot suitability, scan inventory, or
          perform purchasing and adjustment actions.
        </p>
      </div>

      <InventoryItemFilters
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        categories={model.categories}
        departments={model.departments}
        activeCount={activeCount}
        activeSummary={summarizeActiveInventoryItemFilters(
          filters,
          departmentName,
        )}
        resultCount={`${filteredItems.length} of ${model.items.length} items`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-sm text-fg-muted" aria-live="polite">
            <span className="font-numeric tabular-nums text-fg">
              {filteredItems.length}
            </span>{" "}
            of {model.items.length} reagents &amp; supplies
          </p>
          <InventoryItemBrowser
            items={filteredItems}
            selectedId={selectedId}
            onSelect={selectItem}
            isSourceEmpty={model.items.length === 0}
            isFiltered={activeCount > 0}
            onClearFilters={clearAll}
          />
        </div>

        <SelectedInventoryItem
          key={selectedItem?.itemId ?? "none"}
          item={selectedItem}
          activeTab={activeTab}
          onTabChange={setTab}
          onViewLots={() => setTab("lots")}
        />
      </div>
    </div>
  );
}

/** Catches a model-construction failure and shows a safe, stack-free state. */
class InventoryItemsErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-card border border-border bg-surface">
          <ErrorState
            title="Reagents and supplies are unavailable"
            description="The reagents & supplies browser could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface InventoryItemsPageProps {
  /**
   * Builds the reagents & supplies model. Defaults to the Northstar demo adapter —
   * the only place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => InventoryItemsModel;
}

/**
 * Reagents & Supplies Browser route (`/inventory/items`). A read-only master-detail
 * browser of the stored fictional inventory items + reagent lots. Builds the model
 * once at this boundary and passes narrow view-model slices to presentational
 * children. Selection, tab, and filters live in the URL. Read-only — no purchasing,
 * receiving, adjustment, transfer, lot-state change, scanning, or mutation.
 */
export function InventoryItemsPage({
  buildModel = buildDemoInventoryItemsModel,
}: InventoryItemsPageProps = {}) {
  return (
    <InventoryItemsErrorBoundary>
      <InventoryItemsBuilder buildModel={buildModel} />
    </InventoryItemsErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function InventoryItemsBuilder({
  buildModel,
}: {
  buildModel: () => InventoryItemsModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <InventoryItemsContent model={model} />;
}
