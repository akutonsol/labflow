import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Info, PackageSearch } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { InventorySummary } from "./InventorySummary.js";
import { InventoryFilterBar } from "./InventoryFilterBar.js";
import { InventoryTable } from "./InventoryTable.js";
import {
  buildDemoInventoryListModel,
  applyInventoryFilters,
  countActiveInventoryFilters,
  parseInventoryFilters,
  serializeInventoryFilters,
  summarizeActiveInventoryFilters,
  summarizeInventory,
  EMPTY_INVENTORY_FILTERS,
  type InventoryFilters,
  type InventoryListModel,
} from "../model/index.js";

/** The filter params this screen owns in the URL. */
const FILTER_PARAM_KEYS = [
  "q",
  "status",
  "category",
  "department",
  "facility",
  "supplier",
  "lots",
] as const;

function InventoryContent({ model }: { model: InventoryListModel }) {
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Inventory", current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();

  const valid = React.useMemo(
    () => ({
      categories: new Set(model.categories.map((c) => c.id)),
      departments: new Set(model.departments.map((d) => d.id)),
      facilities: new Set(model.facilities.map((f) => f.id)),
      suppliers: new Set(model.manufacturers.map((m) => m.id)),
    }),
    [model],
  );

  const filters = React.useMemo(
    () => parseInventoryFilters(searchParams, valid),
    [searchParams, valid],
  );

  const setFilters = React.useCallback(
    (next: InventoryFilters, opts?: { replace?: boolean }) => {
      const serialized = serializeInventoryFilters(next);
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          for (const key of FILTER_PARAM_KEYS) p.delete(key); // preserve others
          for (const [k, v] of Object.entries(serialized)) p.set(k, v);
          return p;
        },
        { replace: opts?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const clearAll = React.useCallback(
    () => setFilters(EMPTY_INVENTORY_FILTERS),
    [setFilters],
  );

  const filteredRows = React.useMemo(
    () => applyInventoryFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveInventoryFilters(filters);
  const summary = summarizeInventory(model, filteredRows, activeCount > 0);
  const resetSignal = JSON.stringify(serializeInventoryFilters(filters));

  const labelFor = (
    options: readonly { id: string; label: string }[],
    id: string,
  ) => options.find((o) => o.id === id)?.label;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        eyebrow="Laboratory operations"
        title="Inventory"
        description="Browse fictional laboratory inventory items, quantities, stored statuses, and reagent-lot context."
        status={
          <Badge tone="brand" withDot>
            {model.meta.dataContextLabel}
          </Badge>
        }
        secondaryActions={
          <Link
            to="/inventory/items"
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PackageSearch className="size-4" aria-hidden="true" />
            Browse reagents &amp; supplies
          </Link>
        }
      />

      <div
        role="note"
        className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-4"
      >
        <Info
          className="mt-0.5 size-4 shrink-0 text-fg-subtle"
          aria-hidden="true"
        />
        <p className="text-sm text-fg-muted">
          Inventory records on this page are fictional interface examples.
          LabFlow does not calculate replenishment, determine lot suitability,
          monitor stock in real time, or perform purchasing actions.
        </p>
      </div>

      <InventorySummary summary={summary} />

      <InventoryFilterBar
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        categories={model.categories}
        departments={model.departments}
        facilities={model.facilities}
        manufacturers={model.manufacturers}
        activeCount={activeCount}
        activeSummary={summarizeActiveInventoryFilters(filters, {
          category: labelFor(model.categories, filters.category),
          department: labelFor(model.departments, filters.department),
          facility: labelFor(model.facilities, filters.facility),
        })}
        resultCount={`${filteredRows.length} of ${model.rows.length} inventory items`}
      />

      <InventoryTable
        rows={filteredRows}
        isFiltered={activeCount > 0}
        resetSignal={resetSignal}
        onClearFilters={clearAll}
      />
    </div>
  );
}

/** Catches a model-construction failure and shows a safe, stack-free state. */
class InventoryErrorBoundary extends React.Component<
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
            title="Inventory data is unavailable"
            description="The inventory registry could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface InventoryPageProps {
  /**
   * Builds the inventory model. Defaults to the Northstar demo adapter — the only
   * place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => InventoryListModel;
}

/**
 * Inventory Registry route (`/inventory`). A read-only projection of the stored
 * fictional inventory items + reagent-lot context. Builds the model once at this
 * boundary and passes narrow view-model slices to presentational children. Filter
 * state lives in the URL. Read-only — no purchasing, receiving, adjustment,
 * transfer, lot-state change, scanning, or mutation.
 */
export function InventoryPage({
  buildModel = buildDemoInventoryListModel,
}: InventoryPageProps = {}) {
  return (
    <InventoryErrorBoundary>
      <InventoryBuilder buildModel={buildModel} />
    </InventoryErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function InventoryBuilder({
  buildModel,
}: {
  buildModel: () => InventoryListModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <InventoryContent model={model} />;
}
