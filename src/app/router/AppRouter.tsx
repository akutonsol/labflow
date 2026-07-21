import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "./AppRoutes.js";

/** Declarative React Router (SPA) — mounts the route tree under BrowserRouter. */
export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
