/**
 * LabFlow domain — full public entry (**includes runtime Zod schemas**).
 *
 * Use this at data boundaries (fixtures, dataset validation, repositories).
 * Browser **presentation** code must NOT import this barrel — importing any of
 * its values pulls the Zod schemas into the bundle. Presentation code imports the
 * lightweight, Zod-free `src/domain/definitions.ts` instead (enforced by ESLint).
 *
 *   import { OrderSchema, type Order, ORDER_STATUS_METADATA } from "../domain";
 *
 * The module graph is acyclic: common → workflow → entities → this barrel.
 */

// common
export * from "./common/ids.js";
export * from "./common/primitives.js";
export * from "./common/pagination.js";

// workflow — lightweight definitions (values, types, metadata, transitions)…
export * from "./workflow/metadata.js";
export * from "./workflow/statuses.js";
export * from "./workflow/transitions.js";
export * from "./workflow/classifications.js";
// …and the runtime Zod schemas built from them.
export * from "./workflow/schemas.js";
export * from "./workflow/classificationSchemas.js";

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
