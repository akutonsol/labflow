/**
 * Specimen detail — pure, read-only, presentation-ready contracts.
 *
 * This is a **read-only projection** of the fictional Northstar dataset. It is
 * privacy-conscious (a fictional patient display name + demo id only) and
 * **withholds result values, units, reference ranges, and interpretation** —
 * those belong to the dedicated Results module. No React/CSS/colors/icons;
 * entity types are imported type-only so no Zod reaches a browser bundle.
 */
import type {
  SpecimenStatus,
  SpecimenIntegrity,
  OrderPriority,
  WorkItemStatus,
  ResultStatus,
  SemanticTone,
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
  Result,
  Equipment,
  SpecimenType,
  ContainerType,
} from "../../../../domain/index.js";

export type {
  SpecimenStatus,
  SpecimenIntegrity,
  OrderPriority,
  WorkItemStatus,
  ResultStatus,
} from "../../../../domain/definitions.js";

export const SPECIMEN_TYPE_LABELS: Record<SpecimenType, string> = {
  "whole-blood": "Whole blood",
  serum: "Serum",
  plasma: "Plasma",
  urine: "Urine",
  swab: "Swab",
  tissue: "Tissue",
  csf: "CSF",
};

export const CONTAINER_TYPE_LABELS: Record<ContainerType, string> = {
  "edta-tube": "EDTA tube",
  sst: "SST",
  "sodium-citrate": "Sodium citrate",
  "sterile-container": "Sterile container",
  "swab-transport": "Swab transport",
  slide: "Slide",
};

/** The four tabs of the specimen detail view. */
export const SPECIMEN_DETAIL_TABS = [
  "overview",
  "tests",
  "aliquots",
  "activity",
] as const;
export type SpecimenDetailTab = (typeof SPECIMEN_DETAIL_TABS)[number];

/** Header identity for the specimen record. */
export interface SpecimenDetailIdentity {
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly specimenType: SpecimenType;
  readonly specimenTypeLabel: string;
  readonly containerType: ContainerType;
  readonly containerTypeLabel: string;
  readonly status: SpecimenStatus;
  readonly integrity: SpecimenIntegrity;
  readonly priority: OrderPriority;
}

/** Restrained order + fictional-patient context. */
export interface SpecimenOrderContext {
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  readonly demoPatientId: string;
  readonly patientDisplayName: string;
  readonly clientName: string;
  readonly providerDisplayName: string;
}

/** Collection facts (stored timestamps only). */
export interface SpecimenCollection {
  readonly collectionSiteName: string;
  readonly collectionSiteCode: string;
  readonly collectedAt: string | null;
  readonly receivedAt: string | null;
}

/** Laboratory-routing facts (stored counts + timestamps). */
export interface SpecimenRouting {
  readonly destinationFacilityName: string;
  readonly destinationFacilityCode: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  readonly accessionedAt: string | null;
  readonly completedAt: string | null;
  readonly aliquotCount: number;
  readonly orderedTestCount: number;
  readonly workItemCount: number;
}

/** One ordered test + its stored work/result context. No result values. */
export interface SpecimenTestRow {
  readonly orderedTestId: string;
  readonly code: string;
  readonly name: string;
  readonly departmentName: string;
  readonly orderedTestStatus: WorkItemStatus;
  readonly workItemStatus: WorkItemStatus | null;
  readonly equipmentName: string | null;
  readonly operationalException: string | null;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  /** Whether a stored result exists (presence only — never a value). */
  readonly hasResult: boolean;
  readonly resultStatus: ResultStatus | null;
}

/** One stored aliquot. */
export interface SpecimenAliquotRow {
  readonly aliquotId: string;
  readonly label: string;
  readonly status: string;
  readonly departmentName: string;
  readonly createdAt: string | null;
  readonly storageLocation: string | null;
  readonly orderedTestCount: number;
}

/** Activity categories (single-specimen scope). */
export type SpecimenActivityCategory =
  "specimen" | "aliquot" | "work" | "result";

/** One derived, read-only activity event. */
export interface SpecimenActivityEvent {
  readonly key: string;
  readonly category: SpecimenActivityCategory;
  readonly title: string;
  readonly description: string;
  readonly timestamp: string;
  readonly relatedEntityType: SpecimenActivityCategory;
  readonly relatedEntityId: string;
  readonly tone: SemanticTone;
  readonly indicatorKey: string;
}

/** The full, presentation-ready specimen detail model. */
export interface SpecimenDetailModel {
  readonly identity: SpecimenDetailIdentity;
  readonly rejectionReason: string | null;
  readonly operationalException: string | null;
  readonly order: SpecimenOrderContext;
  readonly collection: SpecimenCollection;
  readonly routing: SpecimenRouting;
  readonly tests: readonly SpecimenTestRow[];
  readonly aliquots: readonly SpecimenAliquotRow[];
  readonly activity: readonly SpecimenActivityEvent[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Lookup result: found or an intentional not-found (never a fabricated specimen). */
export type SpecimenDetailLookup =
  | { readonly kind: "found"; readonly model: SpecimenDetailModel }
  | { readonly kind: "not-found"; readonly specimenId: string };

/** Thrown when a required specimen relationship cannot resolve. */
export class SpecimenDetailModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpecimenDetailModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface SpecimenDetailSource {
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
  readonly results: readonly Result[];
  readonly equipment: readonly Equipment[];
  readonly clients: readonly {
    readonly id: string;
    readonly organizationName: string;
  }[];
  readonly referringProviders: readonly {
    readonly id: string;
    readonly displayName: string;
  }[];
}
