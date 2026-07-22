/**
 * Order details feature (Phase 3B). Pure model + demo adapter + read-only UI.
 * The route lazy-imports `components/OrderDetailsPage`. No editing, cancellation,
 * creation, or workflow-transition behavior lives here.
 */
export * from "./model/index.js";
export {
  OrderDetailsPage,
  type OrderDetailsPageProps,
} from "./components/OrderDetailsPage.js";
