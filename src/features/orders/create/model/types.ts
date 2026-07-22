/**
 * Create Order — presentation option model + form contract.
 *
 * This is an **interactive frontend demonstration**: nothing here persists, and
 * the options are read-only projections of the fictional Northstar catalog.
 * Privacy-conscious: patient options carry only display name, date of birth, and
 * administrative sex — never contact, insurance, identifiers, or history. No
 * React/CSS/icons; entity types are imported type-only (no Zod in this file).
 */
import type { OrderPriority } from "../../../../domain/definitions.js";
import type {
  Organization,
  Facility,
  Department,
  DemoPatient,
  Client,
  ReferringProvider,
  CollectionSite,
  TestDefinition,
  TestPanel,
} from "../../../../domain/index.js";

/** Bounds for the two free-text fields (mirrors the domain's 280-char limit). */
export const CLINICAL_NOTE_MAX = 280;
export const COLLECTION_INSTRUCTIONS_MAX = 280;

export interface PatientOption {
  readonly id: string;
  readonly displayName: string;
  readonly dateOfBirth: string;
  readonly administrativeSex: string;
}

export interface ClientOption {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly type: string;
}

export interface ProviderOption {
  readonly id: string;
  readonly clientId: string;
  readonly displayName: string;
  readonly credentials: string | null;
  readonly specialty: string | null;
}

export interface SiteOption {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

export interface FacilityOption {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

export interface DepartmentOption {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface TestOption {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly shortName: string;
  readonly departmentId: string;
  readonly departmentName: string;
  readonly resultKind: string;
  readonly specimenTypes: readonly string[];
  readonly defaultUnit: string | null;
  readonly turnaroundTargetMinutes: number;
}

export interface PanelOption {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly testDefinitionIds: readonly string[];
  readonly departmentName: string | null;
}

export interface PriorityOption {
  readonly value: OrderPriority;
  readonly label: string;
  readonly description: string;
}

export interface CreateOrderOptions {
  readonly patients: readonly PatientOption[];
  /** Only clients that have at least one referring provider (avoids a dead-end). */
  readonly clients: readonly ClientOption[];
  readonly providers: readonly ProviderOption[];
  readonly collectionSites: readonly SiteOption[];
  readonly destinationFacility: FacilityOption;
  readonly departments: readonly DepartmentOption[];
  readonly testDefinitions: readonly TestOption[];
  readonly panels: readonly PanelOption[];
  readonly priorities: readonly PriorityOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/**
 * The form payload. Field names are chosen to map cleanly onto a future API
 * body (`POST /orders`). No diagnoses, billing, insurance, identifiers, consent,
 * accessioning, results, or authorization fields.
 */
export interface CreateOrderFormValues {
  patientId: string;
  clientId: string;
  referringProviderId: string;
  collectionSiteId: string;
  destinationFacilityId: string;
  priority: OrderPriority;
  testDefinitionIds: string[];
  requestedCollectionDate: string;
  requestedCollectionTime: string;
  clinicalNote: string;
  collectionInstructions: string;
}

/** A department group of chosen tests, for the review summary. */
export interface ReviewTestGroup {
  readonly departmentName: string;
  readonly tests: ReadonlyArray<{ code: string; name: string }>;
}

/** Read-only review projection of the form values against the options. */
export interface OrderReview {
  readonly patient: PatientOption | null;
  readonly client: ClientOption | null;
  readonly provider: ProviderOption | null;
  readonly site: SiteOption | null;
  readonly facility: FacilityOption;
  readonly priority: PriorityOption | null;
  readonly requestedCollectionDate: string;
  readonly requestedCollectionTime: string;
  readonly testsByDepartment: readonly ReviewTestGroup[];
  readonly testCount: number;
  readonly clinicalNote: string;
  readonly collectionInstructions: string;
}

/** Thrown when a required source relationship cannot resolve. */
export class CreateOrderOptionsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CreateOrderOptionsError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface CreateOrderSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly demoPatients: readonly DemoPatient[];
  readonly clients: readonly Client[];
  readonly referringProviders: readonly ReferringProvider[];
  readonly collectionSites: readonly CollectionSite[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly testPanels: readonly TestPanel[];
}
