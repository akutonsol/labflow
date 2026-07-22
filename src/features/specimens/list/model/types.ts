/**
 * Specimen list — pure, presentation-ready view-model contracts.
 *
 * A row carries only what the list needs, chosen with **privacy-conscious**
 * intent: a fictional patient display name and demo id, never date of birth,
 * administrative sex, MRN, contact details, diagnosis, insurance, narrative
 * history, or result values. Status and integrity are stored presentation data
 * (no acceptability decision is derived). No React/CSS/colors/icons; entity
 * types are imported type-only so no Zod reaches a browser bundle.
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

/** One row in the specimen list. Presentation-ready, privacy-conscious. */
export interface SpecimenListRow {
  // Identity
  readonly specimenId: string;
  readonly accessionNumber: string;
  // Related order
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  // Fictional patient (display name + demo id only)
  readonly demoPatientId: string;
  readonly patientDisplayName: string;
  // Specimen
  readonly specimenType: SpecimenType;
  readonly specimenTypeLabel: string;
  readonly containerType: ContainerType;
  readonly containerTypeLabel: string;
  readonly status: SpecimenStatus;
  readonly integrity: SpecimenIntegrity;
  readonly rejectionReason: string | null;
  readonly collectedAt: string | null;
  readonly receivedAt: string | null;
  readonly accessionedAt: string | null;
  readonly completedAt: string | null;
  // Location / department
  readonly collectionSiteId: string;
  readonly collectionSiteName: string;
  readonly collectionSiteCode: string;
  readonly destinationFacilityId: string;
  readonly destinationFacilityName: string;
  readonly destinationFacilityCode: string;
  readonly departmentId: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  // Work context
  readonly orderedTestCount: number;
  readonly testSummary: string;
  readonly aliquotCount: number;
  /**
   * Stored operational-exception label from a linked work item, if any (never
   * derived — read straight from `WorkItem.operationalException`). null when
   * none of the specimen's work items carries one.
   */
  readonly operationalException: string | null;
  // Search
  /** Precomputed lowercase haystack for deterministic search. */
  readonly searchText: string;
}

/** Filter state for the specimen list. AND across categories; `all` = no restriction. */
export interface SpecimenListFilters {
  readonly search: string;
  readonly status: string; // "all" | SpecimenStatus
  readonly department: string; // "all" | departmentId
  readonly integrity: string; // "all" | SpecimenIntegrity
  readonly priority: string; // "all" | OrderPriority
}

/** A department option for the filter select. */
export interface SpecimenDepartmentOption {
  readonly id: string;
  readonly name: string;
}

/** A restrained operational summary — stored statuses only, no calculation. */
export interface SpecimenListSummary {
  readonly total: number;
  readonly filtered: number;
  readonly isFiltered: boolean;
  /** expected + collected. */
  readonly pendingReceipt: number;
  /** received. */
  readonly pendingAccessioning: number;
  /** accessioned + in-processing. */
  readonly inProcessing: number;
  readonly rejected: number;
  readonly completed: number;
}

/** The full, presentation-ready specimen list view model. */
export interface SpecimenListModel {
  readonly rows: readonly SpecimenListRow[];
  readonly departments: readonly SpecimenDepartmentOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Thrown when a required specimen relationship cannot resolve. */
export class SpecimenListModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpecimenListModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface SpecimenListSource {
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
