/**
 * Create Order feature (Phase 3C). An interactive, frontend-only demonstration
 * workflow at `/orders/new`. The route lazy-imports `components/CreateOrderPage`.
 * Nothing persists — no dataset mutation, no network, no storage.
 */
export * from "./model/index.js";
export {
  CreateOrderPage,
  type CreateOrderPageProps,
} from "./components/CreateOrderPage.js";
