/**
 * Test Catalog model barrel. Pure core (types, builder, filters) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and
 * imports no React. Consumed by the catalog components and tests.
 */
export * from "./types.js";
export { buildCatalogModel } from "./buildCatalogModel.js";
export {
  EMPTY_CATALOG_FILTERS,
  applyCatalogFilters,
  parseCatalogView,
  parseCatalogFilters,
  parseSelectedTest,
  serializeCatalogFilters,
  countActiveCatalogFilters,
  summarizeCatalog,
} from "./filters.js";
export { catalogSource, buildDemoCatalogModel } from "./demoAdapter.js";
