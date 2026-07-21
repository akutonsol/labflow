/**
 * LabFlow domain — public entry.
 *
 * Every schema, inferred type, workflow status/metadata, transition helper, and
 * classification vocabulary is re-exported here. Consumers (fixtures in Phase 1B,
 * screens later) import from this barrel, e.g.:
 *
 *   import { OrderSchema, type Order, ORDER_STATUS_METADATA } from "../domain";
 *
 * The module graph is acyclic: common → workflow → entities → this barrel.
 */

// common
export * from "./common/ids.js";
export * from "./common/primitives.js";
export * from "./common/pagination.js";

// workflow (metadata, statuses, transitions, classifications)
export * from "./workflow/metadata.js";
export * from "./workflow/statuses.js";
export * from "./workflow/transitions.js";
export * from "./workflow/classifications.js";

// entities
export * from "./organization/organization.js";
export * from "./people/people.js";
export * from "./catalog/catalog.js";
export * from "./orders/orders.js";
export * from "./specimens/specimens.js";
export * from "./work/workItem.js";
export * from "./results/results.js";
export * from "./quality/quality.js";
export * from "./equipment/equipment.js";
export * from "./inventory/inventory.js";
