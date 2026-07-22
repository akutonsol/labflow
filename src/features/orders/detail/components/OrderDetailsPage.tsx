import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { OrderIdentityHeader } from "./OrderIdentityHeader.js";
import { OrderDetailTabs } from "./OrderDetailTabs.js";
import { buildDemoOrderDetailModel } from "../model/demoAdapter.js";
import { ORDER_DETAIL_TABS } from "../model/types.js";
import type {
  OrderDetailLookup,
  OrderDetailModel,
  OrderDetailTab,
} from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const TAB_SET = new Set<string>(ORDER_DETAIL_TABS);

function OrderDetailFound({ model }: { model: OrderDetailModel }) {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Orders", href: "/orders" },
    { label: model.identity.orderNumber, current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: OrderDetailTab =
    rawTab && TAB_SET.has(rawTab) ? (rawTab as OrderDetailTab) : "overview";

  const setTab = React.useCallback(
    (tab: OrderDetailTab) => {
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (tab === "overview")
            p.delete("tab"); // default omitted
          else p.set("tab", tab);
          return p;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <OrderIdentityHeader
        identity={model.identity}
        dataContextLabel={model.meta.dataContextLabel}
      />
      <OrderDetailTabs
        model={model}
        activeTab={activeTab}
        onTabChange={setTab}
      />
    </div>
  );
}

function OrderNotFound() {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Orders", href: "/orders" },
    { label: "Order not found", current: true },
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        eyebrow="Orders"
        title="Order not found"
        description="No demonstration order matches this address. It may have been mistyped."
      />
      <Link to="/orders" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to orders
      </Link>
    </div>
  );
}

/** Catches a model-construction failure (broken relationship) — safe, stack-free. */
class OrderDetailErrorBoundary extends React.Component<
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
        <div className="flex flex-col gap-4">
          <div className="rounded-card border border-border bg-surface">
            <ErrorState
              title="Order details are unavailable"
              description="This order could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/orders" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to orders
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface OrderDetailsPageProps {
  /**
   * Resolves an order's detail lookup by id. Defaults to the Northstar demo
   * adapter — the only place that reaches demo data. Injectable for tests.
   */
  buildLookup?: (orderId: string) => OrderDetailLookup;
}

/**
 * Order details route (`/orders/:orderId`). Builds the lookup once at this
 * boundary: a not-found result renders a safe not-found state; a broken required
 * relationship throws and is caught by the error boundary; a found order renders
 * the identity header + tabbed body. No editing, cancellation, or workflow
 * actions.
 */
export function OrderDetailsPage({
  buildLookup = buildDemoOrderDetailModel,
}: OrderDetailsPageProps = {}) {
  return (
    <OrderDetailErrorBoundary>
      <OrderDetailBuilder buildLookup={buildLookup} />
    </OrderDetailErrorBoundary>
  );
}

function OrderDetailBuilder({
  buildLookup,
}: {
  buildLookup: (orderId: string) => OrderDetailLookup;
}) {
  const { orderId } = useParams();
  const lookup = React.useMemo(
    () => buildLookup(orderId ?? ""),
    [buildLookup, orderId],
  );
  if (lookup.kind === "not-found") return <OrderNotFound />;
  return <OrderDetailFound model={lookup.model} />;
}
