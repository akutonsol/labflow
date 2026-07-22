/**
 * Orders list feature (Phase 3A). Pure model + demo adapter + presentational
 * UI. The route lazy-imports `components/OrdersPage`; no detail/create/edit
 * behavior lives here.
 */
export * from "./model/index.js";
export { OrdersPage, type OrdersPageProps } from "./components/OrdersPage.js";
