import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus, BookOpen } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { OrdersSummary } from "./OrdersSummary.js";
import { OrdersFilterBar } from "./OrdersFilterBar.js";
import { OrdersTable } from "./OrdersTable.js";
import { buildDemoOrderListModel } from "../model/demoAdapter.js";
import {
  applyOrderListFilters,
  countActiveFilters,
  parseOrderListFilters,
  serializeOrderListFilters,
  summarizeActiveFilters,
  summarizeOrders,
} from "../model/filters.js";
import type { OrderListFilters, OrderListModel } from "../model/types.js";

/** The four filter params this screen owns in the URL. */
const FILTER_PARAM_KEYS = ["q", "status", "priority", "site"] as const;

function OrdersContent({ model }: { model: OrderListModel }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const validSiteIds = React.useMemo(
    () => new Set(model.collectionSites.map((s) => s.id)),
    [model.collectionSites],
  );

  // The URL is the single source of truth for filter state.
  const filters = React.useMemo(
    () => parseOrderListFilters(searchParams, validSiteIds),
    [searchParams, validSiteIds],
  );

  const setFilters = React.useCallback(
    (next: OrderListFilters, opts?: { replace?: boolean }) => {
      const serialized = serializeOrderListFilters(next);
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
    () =>
      setFilters({ search: "", status: "all", priority: "all", site: "all" }),
    [setFilters],
  );

  const filteredRows = React.useMemo(
    () => applyOrderListFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveFilters(filters);
  const summary = summarizeOrders(model.rows, filteredRows, activeCount > 0);
  const siteName = model.collectionSites.find(
    (s) => s.id === filters.site,
  )?.name;
  const resetSignal = JSON.stringify(serializeOrderListFilters(filters));

  return (
    <>
      <PageHeader
        eyebrow="Laboratory operations"
        title="Orders"
        description="This screen organizes fictional test orders across clients, collection sites, and laboratory departments."
        status={
          <Badge tone="brand" withDot>
            {model.meta.dataContextLabel}
          </Badge>
        }
        primaryAction={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/orders/test-catalog"
              className="inline-flex h-10 items-center gap-1.5 rounded-control border border-border bg-surface px-4 text-sm font-medium text-fg transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              <BookOpen className="size-4" aria-hidden="true" />
              Test catalog
            </Link>
            <Link
              to="/orders/new"
              className="inline-flex h-10 items-center gap-1.5 rounded-control bg-brand px-4 text-sm font-medium text-fg-on-brand transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              <Plus className="size-4" aria-hidden="true" />
              Create order
            </Link>
          </div>
        }
      />

      <OrdersSummary summary={summary} />

      <OrdersFilterBar
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        collectionSites={model.collectionSites}
        activeCount={activeCount}
        activeSummary={summarizeActiveFilters(filters, siteName)}
        resultCount={`${filteredRows.length} ${filteredRows.length === 1 ? "order" : "orders"}`}
      />

      <OrdersTable
        rows={filteredRows}
        isFiltered={activeCount > 0}
        resetSignal={resetSignal}
        onClearFilters={clearAll}
      />
    </>
  );
}

/** Catches a model-construction failure and shows a safe, stack-free state. */
class OrdersErrorBoundary extends React.Component<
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
            title="Orders are unavailable"
            description="The orders list could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface OrdersPageProps {
  /**
   * Builds the order-list model. Defaults to the Northstar demo adapter — the
   * only place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => OrderListModel;
}

/**
 * Orders list route. Builds the model once at this boundary and passes narrow
 * view-model slices to presentational children. Filter state lives in the URL.
 */
export function OrdersPage({
  buildModel = buildDemoOrderListModel,
}: OrdersPageProps = {}) {
  return (
    <OrdersErrorBoundary>
      <OrdersBuilder buildModel={buildModel} />
    </OrdersErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function OrdersBuilder({ buildModel }: { buildModel: () => OrderListModel }) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <OrdersContent model={model} />;
}
