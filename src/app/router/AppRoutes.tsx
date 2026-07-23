import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../../components/layout/index.js";
import { ModulePage } from "../../pages/ModulePage.js";
import { NotFound } from "../../pages/NotFound.js";
import { DEFAULT_PATH, NAV_ITEMS } from "../navigation/navigation.js";

/**
 * The design-foundation preview is a development/design reference, not a primary
 * buyer-facing route, so it is **code-split**: its status/display primitives and
 * icons load only when `/foundation` is visited, keeping them out of the main
 * application chunk. Shell routes are unaffected.
 */
const FoundationPreview = lazy(() =>
  import("../../preview/FoundationPreview.js").then((m) => ({
    default: m.FoundationPreview,
  })),
);

/**
 * The Operations Overview dashboard is a full buyer-facing feature (charts via
 * Recharts, the data model, and TanStack Table). It is **code-split** so the
 * main shell chunk and every non-dashboard route stay free of that weight; it
 * loads only when `/dashboard` is visited.
 */
const OperationsDashboardPage = lazy(() =>
  import("../../features/operations-dashboard/components/OperationsDashboardPage.js").then(
    (m) => ({ default: m.OperationsDashboardPage }),
  ),
);

/**
 * The Orders list is a full feature (its model + the shared TanStack table). It
 * is **code-split** so the main shell and non-orders routes stay free of it;
 * it loads only when `/orders` is visited. It does not load Recharts.
 */
const OrdersPage = lazy(() =>
  import("../../features/orders/list/components/OrdersPage.js").then((m) => ({
    default: m.OrdersPage,
  })),
);

/**
 * Order details is a dynamic (`/orders/:orderId`) lazy feature. It is code-split
 * separately from the list; both reuse the shared TanStack `data` chunk and load
 * no Recharts.
 */
const OrderDetailsPage = lazy(() =>
  import("../../features/orders/detail/components/OrderDetailsPage.js").then(
    (m) => ({ default: m.OrderDetailsPage }),
  ),
);

/**
 * Create Order is an interactive, frontend-only demonstration workflow (React
 * Hook Form + Zod). It is **code-split** so its form + validation weight (and
 * Zod) load only when `/orders/new` is visited — never on the list, detail, or
 * dashboard routes.
 */
const CreateOrderPage = lazy(() =>
  import("../../features/orders/create/components/CreateOrderPage.js").then(
    (m) => ({ default: m.CreateOrderPage }),
  ),
);

/**
 * The Test Catalog Browser is a read-only feature (its model + the shared
 * TanStack table). It is **code-split** so its weight loads only when
 * `/orders/test-catalog` is visited; it loads no Recharts and no Zod, and reuses
 * the shared `data` chunk.
 */
const TestCatalogPage = lazy(() =>
  import("../../features/orders/catalog/components/TestCatalogPage.js").then(
    (m) => ({ default: m.TestCatalogPage }),
  ),
);

/**
 * The Specimen list is a read-only feature (its model + the shared TanStack
 * table). It is **code-split** so its weight loads only when `/specimens` is
 * visited; it loads no Recharts and no Zod, and reuses the shared `data` chunk.
 */
const SpecimensPage = lazy(() =>
  import("../../features/specimens/list/components/SpecimensPage.js").then(
    (m) => ({ default: m.SpecimensPage }),
  ),
);

/**
 * The Accessioning workspace is an interactive, frontend-only demonstration
 * (queue + selected-specimen workspace with a local, non-persistent form). It is
 * **code-split** so its weight loads only when `/specimens/accessioning` is
 * visited; it carries no Recharts and no Zod, and reuses the shared `data` chunk.
 */
const AccessioningPage = lazy(() =>
  import("../../features/specimens/accessioning/components/AccessioningPage.js").then(
    (m) => ({ default: m.AccessioningPage }),
  ),
);

/**
 * Specimen details is a dynamic (`/specimens/:specimenId`) read-only lazy
 * feature. It is code-split separately; it carries no Recharts, no Zod, and no
 * RHF, and reuses the shared `data` chunk. Its route is registered AFTER the
 * static `specimens/accessioning` route so that never resolves here.
 */
const SpecimenDetailsPage = lazy(() =>
  import("../../features/specimens/detail/components/SpecimenDetailsPage.js").then(
    (m) => ({ default: m.SpecimenDetailsPage }),
  ),
);

/**
 * The unified Work Queue is a read-only feature (its model + the shared TanStack
 * table). It is **code-split** so its weight loads only when `/work-queues` is
 * visited; it loads no Recharts and no Zod, and reuses the shared `data` chunk.
 */
const WorkQueuesPage = lazy(() =>
  import("../../features/work-queues/list/components/WorkQueuesPage.js").then(
    (m) => ({ default: m.WorkQueuesPage }),
  ),
);

/**
 * The Department work queue is a read-only, department-scoped feature at the
 * dynamic `/work-queues/:departmentId`. It is code-split, reuses the shared Work
 * Queue internals + the shared `data` chunk, and carries no Zod/RHF/Recharts.
 */
const DepartmentQueuePage = lazy(() =>
  import("../../features/work-queues/department/components/DepartmentQueuePage.js").then(
    (m) => ({ default: m.DepartmentQueuePage }),
  ),
);

/**
 * Work-item detail is a read-only feature at the dynamic 3-segment
 * `/work-queues/items/:workItemId`. It is code-split, reuses the shared `data`
 * chunk, and carries no Zod/RHF/Recharts. Its route is registered BEFORE the
 * 2-segment `/work-queues/:departmentId` so `items` is never captured as a
 * department id.
 */
const WorkItemDetailsPage = lazy(() =>
  import("../../features/work-queues/detail/components/WorkItemDetailsPage.js").then(
    (m) => ({ default: m.WorkItemDetailsPage }),
  ),
);

/**
 * The Results Registry is a read-only feature at `/results` — the first surface
 * authorized to display fictional result payloads. It is **code-split** so its
 * weight loads only when `/results` is visited; it reuses the shared `data` chunk
 * and carries no Recharts, no RHF, and no Zod. A future `/results/:resultId`
 * detail (and the static `/results/critical`, `/results/reports/:orderId`) are not
 * added in this phase — when added, static children MUST be registered before any
 * dynamic `/results/:resultId`.
 */
/**
 * The Quality Control overview is a read-only feature at `/quality-control`. It is
 * **code-split** so its weight (a stored-status distribution chart via the shared
 * Recharts chart infrastructure) loads only when visited; it carries no RHF and no
 * Zod. The static QC Runs Registry (`/quality-control/runs`, below) is registered
 * before any future dynamic `/quality-control/:param`; the future run-detail route
 * (`/quality-control/runs/:qcRunId`) must be registered after this static route so
 * `runs` is never captured dynamically.
 */
const QualityControlOverviewPage = lazy(() =>
  import("../../features/quality-control/overview/components/QualityControlOverviewPage.js").then(
    (m) => ({ default: m.QualityControlOverviewPage }),
  ),
);

/**
 * The QC Runs Registry — a read-only list of all stored fictional QC runs at the
 * static `/quality-control/runs`. **Code-split**; it reuses the shared DataTable /
 * TanStack `data` chunk and carries no Recharts, no RHF, and no Zod. As a static
 * child it is registered BEFORE any future dynamic `/quality-control/:param`, and
 * before the future run-detail route `/quality-control/runs/:qcRunId`.
 */
const QualityControlRunsPage = lazy(() =>
  import("../../features/quality-control/runs/components/QualityControlRunsPage.js").then(
    (m) => ({ default: m.QualityControlRunsPage }),
  ),
);

/**
 * QC Run Detail — a read-only detail of ONE stored fictional QC run at the dynamic
 * `/quality-control/runs/:qcRunId`. **Code-split**; it reuses no TanStack/Recharts
 * and carries no RHF/Zod. It is registered AFTER the static `/quality-control/runs`
 * (and the exact `/quality-control`) so those never resolve here.
 */
const QualityControlRunDetailsPage = lazy(() =>
  import("../../features/quality-control/detail/components/QualityControlRunDetailsPage.js").then(
    (m) => ({ default: m.QualityControlRunDetailsPage }),
  ),
);

/**
 * The Equipment Registry is a read-only feature at `/equipment`. It is
 * **code-split** so its weight loads only when visited; it reuses the shared
 * `data` (TanStack) chunk and carries no Recharts, no RHF, and no Zod. A future
 * Equipment Detail (`/equipment/:equipmentId`, with a maintenance tab) is not built
 * here — when added, the static `/equipment` list stays above any dynamic
 * `/equipment/:param`, and the detail is registered as its own dynamic route.
 */
const EquipmentPage = lazy(() =>
  import("../../features/equipment/list/components/EquipmentPage.js").then(
    (m) => ({ default: m.EquipmentPage }),
  ),
);

/**
 * Equipment Detail — a read-only detail of ONE stored fictional equipment item at
 * the dynamic `/equipment/:equipmentId`, with URL-driven Overview / Maintenance
 * tabs. **Code-split**; it reuses no TanStack/Recharts and carries no RHF/Zod. It is
 * registered AFTER the static `/equipment` (a FEATURE_ROUTES entry) so the list is
 * never captured dynamically.
 */
const EquipmentDetailsPage = lazy(() =>
  import("../../features/equipment/detail/components/EquipmentDetailsPage.js").then(
    (m) => ({ default: m.EquipmentDetailsPage }),
  ),
);

/**
 * The Inventory Registry is a read-only feature at `/inventory`. It is
 * **code-split** so its weight loads only when visited; it reuses the shared `data`
 * (TanStack) chunk and carries no Recharts, no RHF, and no Zod. Future Inventory
 * screens (`/inventory/items` Reagents & Supplies, and the dynamic
 * `/inventory/lots/:lotId` Lot Details) are not built here — when added, the static
 * `/inventory` and `/inventory/items` stay above the dynamic `/inventory/lots/:lotId`.
 */
const InventoryPage = lazy(() =>
  import("../../features/inventory/list/components/InventoryPage.js").then(
    (m) => ({ default: m.InventoryPage }),
  ),
);

/**
 * The Reagents & Supplies Browser is a read-only master-detail feature at the static
 * `/inventory/items`. **Code-split**; it reuses no TanStack/Recharts and carries no
 * RHF/Zod. As a static child it is registered BEFORE any future dynamic
 * `/inventory/lots/:lotId` (Lot Details) so those paths are never captured here.
 */
const InventoryItemsPage = lazy(() =>
  import("../../features/inventory/items/components/InventoryItemsPage.js").then(
    (m) => ({ default: m.InventoryItemsPage }),
  ),
);

const ResultsPage = lazy(() =>
  import("../../features/results/list/components/ResultsPage.js").then((m) => ({
    default: m.ResultsPage,
  })),
);

/**
 * The Result Entry Workbench is a frontend-only presentation workflow at the
 * work-item-centered `/results/items/:workItemId`. It is **code-split** so its
 * weight loads only when visited; it reuses the shared `data` chunk and carries no
 * Recharts, no RHF, and no Zod (its draft form uses a pure validator). It is
 * registered BEFORE any future dynamic `/results/:param`; the static
 * `/results/critical` and `/results/reports/:orderId` (when added) must also
 * precede such a route.
 */
const ResultWorkbenchPage = lazy(() =>
  import("../../features/results/workbench/components/ResultWorkbenchPage.js").then(
    (m) => ({ default: m.ResultWorkbenchPage }),
  ),
);

/**
 * The Critical Results workspace is a read-only master-detail view (with a
 * presentation-only acknowledgment demonstration) at the static `/results/critical`.
 * It is **code-split**; it reuses the shared `data` + `forms` chunks and carries no
 * Recharts, no RHF, and no Zod. As a static Results child it MUST be registered
 * before the dynamic `/results/items/:workItemId` and any future `/results/:param`.
 */
const CriticalResultsPage = lazy(() =>
  import("../../features/results/critical/components/CriticalResultsPage.js").then(
    (m) => ({ default: m.CriticalResultsPage }),
  ),
);

/**
 * The Order Result Report Preview is a read-only, print-optimized preview at the
 * order-centered `/results/reports/:orderId`. It is **code-split**; it reuses the
 * shared `data` chunk and carries no Recharts, no RHF, no Zod, and no PDF/print
 * library (it uses the browser's own print dialog). As a `/results/reports/…` route
 * it is registered after the static `/results/critical` and the dynamic
 * `/results/items/:workItemId`, and before any future dynamic `/results/:param`.
 */
const ReportPreviewPage = lazy(() =>
  import("../../features/results/report/components/ReportPreviewPage.js").then(
    (m) => ({ default: m.ReportPreviewPage }),
  ),
);

/** Restrained in-shell fallback while a lazy feature route loads. */
function ShellRouteFallback({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-64 items-center justify-center text-sm text-fg-muted"
    >
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Paths that render a real feature screen instead of the module placeholder. */
const FEATURE_ROUTES: Record<string, ReactNode> = {
  "/dashboard": (
    <Suspense fallback={<ShellRouteFallback label="Loading dashboard…" />}>
      <OperationsDashboardPage />
    </Suspense>
  ),
  "/orders": (
    <Suspense fallback={<ShellRouteFallback label="Loading orders…" />}>
      <OrdersPage />
    </Suspense>
  ),
  "/specimens": (
    <Suspense fallback={<ShellRouteFallback label="Loading specimens…" />}>
      <SpecimensPage />
    </Suspense>
  ),
  "/work-queues": (
    <Suspense fallback={<ShellRouteFallback label="Loading work queues…" />}>
      <WorkQueuesPage />
    </Suspense>
  ),
  "/results": (
    <Suspense fallback={<ShellRouteFallback label="Loading results…" />}>
      <ResultsPage />
    </Suspense>
  ),
  "/quality-control": (
    <Suspense
      fallback={<ShellRouteFallback label="Loading quality control…" />}
    >
      <QualityControlOverviewPage />
    </Suspense>
  ),
  "/equipment": (
    <Suspense fallback={<ShellRouteFallback label="Loading equipment…" />}>
      <EquipmentPage />
    </Suspense>
  ),
  "/inventory": (
    <Suspense fallback={<ShellRouteFallback label="Loading inventory…" />}>
      <InventoryPage />
    </Suspense>
  ),
};

/** Restrained, accessible fallback while the split chunk loads. */
function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-canvas text-sm text-fg-muted"
    >
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/**
 * The route tree, router-agnostic so it can be mounted under BrowserRouter in
 * the app and MemoryRouter in tests.
 *
 * - `/foundation` → standalone design-foundation preview (outside the shell, lazy).
 * - shell layout → `/` redirects to the default path, each configured module
 *   route renders the metadata-driven placeholder, and unknown paths render the
 *   not-found page (still inside the shell).
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/foundation"
        element={
          <Suspense fallback={<RouteFallback />}>
            <FoundationPreview />
          </Suspense>
        }
      />
      <Route element={<AppShell />}>
        <Route index element={<Navigate to={DEFAULT_PATH} replace />} />
        {/* Static child routes rank above the dynamic detail route. */}
        <Route
          path="orders/new"
          element={
            <Suspense fallback={<ShellRouteFallback label="Loading form…" />}>
              <CreateOrderPage />
            </Suspense>
          }
        />
        <Route
          path="orders/test-catalog"
          element={
            <Suspense
              fallback={<ShellRouteFallback label="Loading catalog…" />}
            >
              <TestCatalogPage />
            </Suspense>
          }
        />
        {/* Static child of /specimens — MUST rank above the dynamic
            `specimens/:specimenId` below so it is never captured by it. */}
        <Route
          path="specimens/accessioning"
          element={
            <Suspense
              fallback={<ShellRouteFallback label="Loading accessioning…" />}
            >
              <AccessioningPage />
            </Suspense>
          }
        />
        {/* Dynamic detail routes (more specific than their list route; ranked
            after the static `specimens/accessioning` route above). */}
        <Route
          path="specimens/:specimenId"
          element={
            <Suspense
              fallback={<ShellRouteFallback label="Loading specimen…" />}
            >
              <SpecimenDetailsPage />
            </Suspense>
          }
        />
        <Route
          path="orders/:orderId"
          element={
            <Suspense fallback={<ShellRouteFallback label="Loading order…" />}>
              <OrderDetailsPage />
            </Suspense>
          }
        />
        {/* Work-item detail — the dynamic 3-segment route. Registered BEFORE the
            2-segment department route below so `items` is never captured as a
            department id. */}
        <Route
          path="work-queues/items/:workItemId"
          element={
            <Suspense
              fallback={<ShellRouteFallback label="Loading work item…" />}
            >
              <WorkItemDetailsPage />
            </Suspense>
          }
        />
        {/* Critical Results workspace — a STATIC Results child. It is registered
            BEFORE the dynamic `results/items/:workItemId` (and any future
            `/results/:param`) so `critical` is never captured dynamically. */}
        <Route
          path="results/critical"
          element={
            <Suspense
              fallback={
                <ShellRouteFallback label="Loading critical results…" />
              }
            >
              <CriticalResultsPage />
            </Suspense>
          }
        />
        {/* Result Entry Workbench — the work-item-centered 3-segment route. It is
            registered BEFORE any future dynamic `/results/:param`; the static
            `/results/critical` (above) and `/results/reports/:orderId` (when added)
            must also precede such a route so `items` is never captured dynamically. */}
        <Route
          path="results/items/:workItemId"
          element={
            <Suspense
              fallback={
                <ShellRouteFallback label="Loading result workbench…" />
              }
            >
              <ResultWorkbenchPage />
            </Suspense>
          }
        />
        {/* Order Result Report Preview — the order-centered `/results/reports/…`
            route. Ranked after the static `results/critical` and the 3-segment
            `results/items/:workItemId`, and before any future `/results/:param`. */}
        <Route
          path="results/reports/:orderId"
          element={
            <Suspense
              fallback={<ShellRouteFallback label="Loading report preview…" />}
            >
              <ReportPreviewPage />
            </Suspense>
          }
        />
        {/* Department work queue — the dynamic 2-segment route. */}
        <Route
          path="work-queues/:departmentId"
          element={
            <Suspense
              fallback={
                <ShellRouteFallback label="Loading department queue…" />
              }
            >
              <DepartmentQueuePage />
            </Suspense>
          }
        />
        {/* QC Runs Registry — a STATIC child of /quality-control. Registered
            BEFORE the dynamic run-detail `quality-control/runs/:qcRunId` and any
            future dynamic `/quality-control/:param` so `runs` is never captured
            dynamically. The exact `/quality-control` overview is a FEATURE_ROUTES
            entry rendered via the NAV_ITEMS map below. */}
        <Route
          path="quality-control/runs"
          element={
            <Suspense
              fallback={<ShellRouteFallback label="Loading QC runs…" />}
            >
              <QualityControlRunsPage />
            </Suspense>
          }
        />
        {/* QC Run Detail — the dynamic 3-segment route, ranked AFTER the static
            `quality-control/runs` above so that list is never captured here. */}
        <Route
          path="quality-control/runs/:qcRunId"
          element={
            <Suspense fallback={<ShellRouteFallback label="Loading QC run…" />}>
              <QualityControlRunDetailsPage />
            </Suspense>
          }
        />
        {/* Equipment Detail — the dynamic 2-segment route. The exact `/equipment`
            registry is a FEATURE_ROUTES entry (rendered via the NAV_ITEMS map
            below); this dynamic child never captures it. */}
        <Route
          path="equipment/:equipmentId"
          element={
            <Suspense
              fallback={<ShellRouteFallback label="Loading equipment…" />}
            >
              <EquipmentDetailsPage />
            </Suspense>
          }
        />
        {/* Reagents & Supplies Browser — a STATIC child of /inventory. Registered
            BEFORE any future dynamic `/inventory/lots/:lotId` so those paths are
            never captured here. The exact `/inventory` registry is a FEATURE_ROUTES
            entry rendered via the NAV_ITEMS map below. */}
        <Route
          path="inventory/items"
          element={
            <Suspense
              fallback={<ShellRouteFallback label="Loading reagents…" />}
            >
              <InventoryItemsPage />
            </Suspense>
          }
        />
        {NAV_ITEMS.map((item) => (
          <Route
            key={item.path}
            path={item.path.slice(1)}
            element={FEATURE_ROUTES[item.path] ?? <ModulePage />}
          />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
