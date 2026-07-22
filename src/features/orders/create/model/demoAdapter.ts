/**
 * Demo/production adapter for Create Order — the **only** create-order file that
 * reaches the data layer. It reads the frozen `DEMO_DATASET` collections and
 * delegates to the pure `buildCreateOrderOptions`. It performs **no** mutation
 * and offers no create/write method: this workflow never persists.
 *
 * **Replacing with an API:** reimplement `createOrderSource()` to assemble a
 * `CreateOrderSource` from your catalog/directory endpoints; keep calling
 * `buildCreateOrderOptions`. On submit, POST the form values (they already map to
 * an order payload) and validate the response — see CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { DEMO_TODAY, DEMO_NOW } from "../../../../demo/clock.js";
import { buildCreateOrderOptions } from "./buildCreateOrderOptions.js";
import type {
  CreateOrderFormValues,
  CreateOrderOptions,
  CreateOrderSource,
} from "./types.js";

export function createOrderSource(): CreateOrderSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    demoPatients: DEMO_DATASET.demoPatients,
    clients: DEMO_DATASET.clients,
    referringProviders: DEMO_DATASET.referringProviders,
    collectionSites: DEMO_DATASET.collectionSites,
    testDefinitions: DEMO_DATASET.testDefinitions,
    testPanels: DEMO_DATASET.testPanels,
  };
}

/** Build the read-only Create Order options over the demo dataset. */
export function buildDemoCreateOrderOptions(): CreateOrderOptions {
  return buildCreateOrderOptions(createOrderSource());
}

/**
 * Neutral, deterministic default form values. Nothing is preselected except the
 * single destination facility and a routine priority; the collection date/time
 * are tied to the **frozen demo clock** (never the wall clock).
 */
export function createOrderDefaults(
  options: CreateOrderOptions,
): CreateOrderFormValues {
  return {
    patientId: "",
    clientId: "",
    referringProviderId: "",
    collectionSiteId: "",
    destinationFacilityId: options.destinationFacility.id,
    priority: "routine",
    testDefinitionIds: [],
    requestedCollectionDate: DEMO_TODAY,
    requestedCollectionTime: DEMO_NOW.slice(11, 16), // "09:30" from the demo clock
    clinicalNote: "",
    collectionInstructions: "",
  };
}
