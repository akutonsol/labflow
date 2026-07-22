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

/** Restrained in-shell fallback while a lazy feature route loads. */
function ShellRouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-64 items-center justify-center text-sm text-fg-muted"
    >
      <span className="sr-only">Loading dashboard…</span>
    </div>
  );
}

/** Paths that render a real feature screen instead of the module placeholder. */
const FEATURE_ROUTES: Record<string, ReactNode> = {
  "/dashboard": (
    <Suspense fallback={<ShellRouteFallback />}>
      <OperationsDashboardPage />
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
