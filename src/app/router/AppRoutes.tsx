import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../../components/layout/index.js";
import { ModulePage } from "../../pages/ModulePage.js";
import { NotFound } from "../../pages/NotFound.js";
import { FoundationPreview } from "../../preview/FoundationPreview.js";
import { DEFAULT_PATH, NAV_ITEMS } from "../navigation/navigation.js";

/**
 * The route tree, router-agnostic so it can be mounted under BrowserRouter in
 * the app and MemoryRouter in tests.
 *
 * - `/foundation` → standalone design-foundation preview (outside the shell).
 * - shell layout → `/` redirects to the default path, each configured module
 *   route renders the metadata-driven placeholder, and unknown paths render the
 *   not-found page (still inside the shell).
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/foundation" element={<FoundationPreview />} />
      <Route element={<AppShell />}>
        <Route index element={<Navigate to={DEFAULT_PATH} replace />} />
        {NAV_ITEMS.map((item) => (
          <Route
            key={item.path}
            path={item.path.slice(1)}
            element={<ModulePage />}
          />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
