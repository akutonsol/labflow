/**
 * Accessioning workspace — pure, presentation-ready contracts for a
 * **frontend-only demonstration**. Nothing here persists: the model is a
 * read-only projection of the fictional Northstar dataset used to show how an
 * accessioning queue + workspace could be designed.
 *
 * Privacy-conscious: rows carry a fictional patient display name and demo id
 * only — never date of birth, administrative sex, MRN, contact details,
 * diagnosis, insurance, history, or result values. No React/CSS/colors/icons;
 * entity types are imported type-only so no Zod reaches a browser bundle.
 */
import type {
  SpecimenStatus,
  SpecimenIntegrity,
  OrderPriority,
} from "../../../../domain/definitions.js";
import type {
  Organization,
  Facility,
  Department,
  Specimen,
  Aliquot,
  Order,
  OrderedTest,
  TestDefinition,
  DemoPatient,
  CollectionSite,
  WorkItem,
  SpecimenType,
  ContainerType,
} from "../../../../domain/index.js";

export type {
  SpecimenStatus,
  SpecimenIntegrity,
  OrderPriority,
} from "../../../../domain/definitions.js";

/** Human labels for stored specimen-type codes (display text only). */
export const SPECIMEN_TYPE_LABELS: Record<SpecimenType, string> = {
  "whole-blood": "Whole blood",
  serum: "Serum",
  plasma: "Plasma",
  urine: "Urine",
  swab: "Swab",
  tissue: "Tissue",
  csf: "CSF",
};

/** Human labels for stored container-type codes (display text only). */
export const CONTAINER_TYPE_LABELS: Record<ContainerType, string> = {
  "edta-tube": "EDTA tube",
  sst: "SST",
  "sodium-citrate": "Sodium citrate",
  "sterile-container": "Sterile container",
  "swab-transport": "Swab transport",
  slide: "Slide",
};

/** The three queue groups the workspace offers. */
export const ACCESSIONING_QUEUE_VALUES = [
  "ready",
  "incoming",
  "other",
] as const;
export type AccessioningQueueGroup = (typeof ACCESSIONING_QUEUE_VALUES)[number];

export const QUEUE_GROUP_LABELS: Record<AccessioningQueueGroup, string> = {
  ready: "Ready for demonstration",
  incoming: "Incoming",
  other: "Other active specimens",
};

/** Bound for the optional local handling note. */
export const HANDLING_NOTE_MAX = 240;

/** A resolved ordered test (thin). */
export interface AccessioningTestRef {
  readonly code: string;
  readonly name: string;
}

/** One queue row — presentation-ready, privacy-conscious, fully resolved. */
export interface AccessioningRow {
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  readonly demoPatientId: string;
  readonly patientDisplayName: string;
  readonly specimenType: SpecimenType;
  readonly specimenTypeLabel: string;
  readonly containerType: ContainerType;
  readonly containerTypeLabel: string;
  readonly status: SpecimenStatus;
  readonly integrity: SpecimenIntegrity;
  readonly collectionSiteId: string;
  readonly collectionSiteName: string;
  readonly collectionSiteCode: string;
  readonly destinationFacilityId: string;
  readonly destinationFacilityName: string;
  readonly destinationFacilityCode: string;
  readonly departmentId: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  readonly collectedAt: string | null;
  readonly receivedAt: string | null;
  readonly accessionedAt: string | null;
  readonly orderedTests: readonly AccessioningTestRef[];
  readonly orderedTestCount: number;
  readonly testSummary: string;
  readonly aliquotCount: number;
  /** Stored operational-exception label from a linked work item, if any. */
  readonly operationalException: string | null;
  readonly queueGroup: AccessioningQueueGroup;
  /** Only `ready` (received) rows may complete the demonstration. */
  readonly eligible: boolean;
  /** Precomputed lowercase haystack for deterministic search. */
  readonly searchText: string;
}

/** A department option for the filter + the local form. */
export interface AccessioningDepartmentOption {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

/** Queue filter state. AND across categories; `all` = no restriction. */
export interface AccessioningFilters {
  readonly search: string;
  readonly queue: string; // "all" | AccessioningQueueGroup
  readonly priority: string; // "all" | OrderPriority
  readonly department: string; // "all" | departmentId
}

/** Group counts for the queue headings / summary. */
export interface AccessioningGroupCounts {
  readonly ready: number;
  readonly incoming: number;
  readonly other: number;
  readonly total: number;
}

/** The full, presentation-ready accessioning view model. */
export interface AccessioningModel {
  /** Queue-eligible rows (received/collected/expected/accessioned/in-processing). */
  readonly rows: readonly AccessioningRow[];
  readonly departments: readonly AccessioningDepartmentOption[];
  readonly groups: AccessioningGroupCounts;
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Local, non-persistent form state for a received specimen. */
export interface AccessioningFormValues {
  readonly destinationDepartmentId: string;
  readonly integrity: string;
  readonly handlingNote: string;
  readonly routingAcknowledged: boolean;
}

/** Thrown when a required accessioning relationship cannot resolve. */
export class AccessioningModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccessioningModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface AccessioningSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly specimens: readonly Specimen[];
  readonly aliquots: readonly Aliquot[];
  readonly orders: readonly Order[];
  readonly orderedTests: readonly OrderedTest[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly demoPatients: readonly DemoPatient[];
  readonly collectionSites: readonly CollectionSite[];
  readonly facilities: readonly Facility[];
  readonly workItems: readonly WorkItem[];
}
