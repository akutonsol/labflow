/**
 * Test Catalog Browser feature (Phase 3D). A read-only browser at
 * `/orders/test-catalog` over the fictional catalog — tests, panels, and
 * reference-range presentation. The route lazy-imports `components/TestCatalogPage`.
 * Nothing is configured, ordered, mutated, or persisted.
 */
export * from "./model/index.js";
export {
  TestCatalogPage,
  type TestCatalogPageProps,
} from "./components/TestCatalogPage.js";
