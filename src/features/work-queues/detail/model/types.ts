/**
 * Work-item detail — pure, read-only, presentation-ready contracts.
 *
 * A **read-only projection** of the fictional Northstar dataset for ONE work
 * item. Privacy-conscious (a fictional patient display name + demo id only) and
 * **withholds result values, units, reference ranges, and interpretation** —
 * only result *workflow status* + workflow timestamps are projected. Assigned
 * staff is a stored operational relationship (display name + role only) — never a
 * performer/authorizer/owner claim. No React/CSS/colors/icons; entity types are
 * imported type-only so no Zod reaches a browser bundle.
 */
import type {
  WorkItemStatus,
  ResultStatus,
  EquipmentStatus,
  OrderPriority,
  SpecimenStatus,
  SpecimenIntegrity,
  OperationalException,
  SemanticTone,
} from "../../../../domain/definitions.js";
import type {
  Organization,
  Facility,
  Department,
  WorkItem,
  OrderedTest,
  TestDefinition,
  Specimen,
  Order,
  DemoPatient,
  CollectionSite,
  StaffUser,
  StaffRole,
  Equipment,
  Result,
  SpecimenType,
  ContainerType,
} from "../../../../domain/index.js";

export type {
  WorkItemStatus,
  ResultStatus,
  EquipmentStatus,
  OrderPriority,
  SpecimenStatus,
  SpecimenIntegrity,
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

/** Human labels for stored staff-role codes (display text only). */
export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  "laboratory-director": "Laboratory director",
  "section-supervisor": "Section supervisor",
  "medical-laboratory-scientist": "Medical laboratory scientist",
  "accessioning-technician": "Accessioning technician",
  "quality-manager": "Quality manager",
  "inventory-coordinator": "Inventory coordinator",
  administrator: "Administrator",
};

/** The four tabs of the work-item detail view. */
export const WORK_ITEM_DETAIL_TABS = [
  "overview",
  "relationships",
  "result",
  "activity",
] as const;
export type WorkItemDetailTab = (typeof WORK_ITEM_DETAIL_TABS)[number];

/** Header identity for the work-item record. */
export interface WorkItemDetailIdentity {
  readonly workItemId: string;
  readonly status: WorkItemStatus;
  readonly testCode: string;
  readonly testName: string;
  readonly priority: OrderPriority;
  readonly operationalException: OperationalException | null;
  readonly operationalExceptionLabel: string | null;
  readonly departmentId: string;
  readonly departmentName: string;
}

/** Stored work-item facts (Overview A). Optional timestamps may be null. */
export interface WorkItemCore {
  readonly workItemId: string;
  readonly status: WorkItemStatus;
  readonly queuedAt: string;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly targetCompletionAt: string | null;
  readonly operationalExceptionLabel: string | null;
  readonly holdReason: string | null;
}

/** Ordered-test context (Overview B). */
export interface WorkItemOrderedTestContext {
  readonly orderedTestId: string;
  readonly code: string;
  readonly name: string;
  readonly status: WorkItemStatus;
  readonly departmentName: string;
}

/**
 * Assignment context (Overview C). Assigned staff/equipment are OPTIONAL stored
 * relationships. Staff is a fictional operational assignment — never a claim that
 * the person performed the test, authorized a result, or currently owns the item.
 */
export interface WorkItemAssignment {
  readonly staffId: string | null;
  readonly staffName: string | null;
  readonly staffRoleLabel: string | null;
  readonly equipmentId: string | null;
  readonly equipmentName: string | null;
  readonly equipmentModel: string | null;
  readonly equipmentStatus: EquipmentStatus | null;
}

/** Routing context (Overview D). */
export interface WorkItemRouting {
  readonly facilityName: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  readonly collectionSiteName: string;
  readonly collectionSiteCode: string;
}

/** Order node of the relationship chain. */
export interface WorkItemRelOrder {
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  readonly demoPatientId: string;
  readonly patientDisplayName: string;
}

/** Specimen node of the relationship chain. */
export interface WorkItemRelSpecimen {
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly specimenTypeLabel: string;
  readonly containerTypeLabel: string;
  readonly status: SpecimenStatus;
  readonly integrity: SpecimenIntegrity;
}

/** Ordered-test node of the relationship chain. */
export interface WorkItemRelOrderedTest {
  readonly orderedTestId: string;
  readonly code: string;
  readonly name: string;
  readonly status: WorkItemStatus;
}

/** Work-item node of the relationship chain. */
export interface WorkItemRelWorkItem {
  readonly workItemId: string;
  readonly status: WorkItemStatus;
  readonly departmentName: string;
}

/**
 * Result **workflow** context — presence, workflow status, and workflow
 * timestamps ONLY. Never a value, unit, reference range, interpretation, or
 * verifier identity. `null` when no result is stored.
 */
export interface WorkItemResultContext {
  readonly resultId: string;
  readonly status: ResultStatus;
  readonly enteredAt: string | null;
  readonly verifiedAt: string | null;
  readonly releasedAt: string | null;
}

/** Activity categories (single-work-item scope). */
export type WorkItemActivityCategory = "work" | "specimen" | "result";

/** One derived, read-only activity event. */
export interface WorkItemActivityEvent {
  readonly key: string;
  readonly category: WorkItemActivityCategory;
  readonly title: string;
  readonly description: string;
  readonly timestamp: string;
  readonly relatedEntityType: WorkItemActivityCategory;
  readonly relatedEntityId: string;
  readonly tone: SemanticTone;
  readonly indicatorKey: string;
}

/** The full, presentation-ready work-item detail model. */
export interface WorkItemDetailModel {
  readonly identity: WorkItemDetailIdentity;
  readonly core: WorkItemCore;
  readonly orderedTest: WorkItemOrderedTestContext;
  readonly assignment: WorkItemAssignment;
  readonly routing: WorkItemRouting;
  readonly relationships: {
    readonly order: WorkItemRelOrder;
    readonly specimen: WorkItemRelSpecimen;
    readonly orderedTest: WorkItemRelOrderedTest;
    readonly workItem: WorkItemRelWorkItem;
    readonly result: WorkItemResultContext | null;
  };
  readonly result: WorkItemResultContext | null;
  readonly activity: readonly WorkItemActivityEvent[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Lookup result: found or an intentional not-found (never a fabricated item). */
export type WorkItemDetailLookup =
  | { readonly kind: "found"; readonly model: WorkItemDetailModel }
  | { readonly kind: "not-found"; readonly workItemId: string };

/** Thrown when a required work-item relationship cannot resolve. */
export class WorkItemDetailModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkItemDetailModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface WorkItemDetailSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly workItems: readonly WorkItem[];
  readonly orderedTests: readonly OrderedTest[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly specimens: readonly Specimen[];
  readonly orders: readonly Order[];
  readonly demoPatients: readonly DemoPatient[];
  readonly collectionSites: readonly CollectionSite[];
  readonly facilities: readonly Facility[];
  readonly staffUsers: readonly StaffUser[];
  readonly equipment: readonly Equipment[];
  readonly results: readonly Result[];
}
