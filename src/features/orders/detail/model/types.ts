/**
 * Order details — pure, presentation-ready view-model contracts.
 *
 * Privacy-conscious: the patient summary carries only the fictional
 * demonstration fields the screen inventory allows (display name, date of birth,
 * administrative sex). It never carries address, phone, email, insurance,
 * government identifiers, diagnoses, narrative history, or a medical-record
 * number. No React/CSS/icons; entity types are imported type-only (no Zod).
 */
import type {
  OrderStatus,
  OrderPriority,
  WorkItemStatus,
  ResultStatus,
  ResultInterpretation,
  SpecimenStatus,
  SpecimenIntegrity,
  SemanticTone,
} from "../../../../domain/definitions.js";

export type OrderDetailTab = "overview" | "tests" | "specimens" | "activity";
export const ORDER_DETAIL_TABS: readonly OrderDetailTab[] = [
  "overview",
  "tests",
  "specimens",
  "activity",
];

export interface OrderIdentity {
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  readonly status: OrderStatus;
  readonly orderedAt: string;
  readonly collectedAt: string | null;
  readonly receivedAt: string | null;
  readonly createdByName: string | null;
  readonly clinicalNote: string | null;
  readonly orderedTestCount: number;
  readonly specimenCount: number;
}

/** Fictional patient summary — a demonstration reference, not a patient record. */
export interface OrderPatientSummary {
  readonly id: string;
  readonly displayName: string;
  readonly dateOfBirth: string;
  readonly administrativeSex: string;
}

export interface OrderClientProvider {
  readonly clientId: string;
  readonly clientCode: string;
  readonly clientName: string;
  readonly clientType: string;
  readonly providerId: string;
  readonly providerDisplayName: string;
  readonly providerCredentials: string | null;
  readonly providerSpecialty: string | null;
  readonly collectionSiteName: string;
  readonly collectionSiteCode: string;
  readonly destinationFacilityName: string;
  readonly destinationFacilityCode: string;
}

export interface OrderTestRow {
  readonly orderedTestId: string;
  readonly testDefinitionId: string;
  readonly code: string;
  readonly name: string;
  readonly shortName: string;
  readonly departmentId: string;
  readonly departmentCode: string;
  readonly departmentName: string;
  readonly priority: OrderPriority;
  readonly status: WorkItemStatus;
  readonly specimenId: string | null;
  readonly accessionNumber: string | null;
  readonly workItemId: string | null;
  readonly workItemStatus: WorkItemStatus | null;
  readonly targetCompletionAt: string | null;
  readonly resultId: string | null;
  readonly resultStatus: ResultStatus | null;
  readonly resultInterpretation: ResultInterpretation | null;
}

export interface OrderSpecimenRow {
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly specimenType: string;
  readonly containerType: string;
  readonly departmentId: string;
  readonly departmentCode: string;
  readonly departmentName: string;
  readonly status: SpecimenStatus;
  readonly integrity: SpecimenIntegrity;
  readonly collectedAt: string | null;
  readonly receivedAt: string | null;
  readonly accessionedAt: string | null;
  readonly completedAt: string | null;
  readonly rejectionReason: string | null;
  readonly aliquotCount: number;
  readonly orderedTestCount: number;
}

export type ActivityEntityType = "order" | "specimen" | "workItem" | "result";

export interface OrderActivityEvent {
  readonly key: string;
  readonly eventType: string;
  readonly eventLabel: string;
  readonly description: string;
  readonly timestamp: string;
  readonly relatedEntityType: ActivityEntityType;
  readonly relatedEntityId: string;
  readonly tone: SemanticTone;
  readonly indicatorKey: string;
  readonly presentationOnly: boolean;
}

export interface OrderDetailMeta {
  readonly organizationName: string;
  readonly facilityName: string;
  readonly dataContextLabel: string;
  readonly timezone: string;
  readonly tabs: readonly OrderDetailTab[];
}

export interface OrderDetailModel {
  readonly meta: OrderDetailMeta;
  readonly identity: OrderIdentity;
  readonly patient: OrderPatientSummary;
  readonly clientProvider: OrderClientProvider;
  readonly tests: readonly OrderTestRow[];
  readonly specimens: readonly OrderSpecimenRow[];
  readonly activity: readonly OrderActivityEvent[];
}

/** Discriminated lookup outcome — found vs. a well-formed-but-unknown order. */
export type OrderDetailLookup =
  | { readonly kind: "found"; readonly model: OrderDetailModel }
  | { readonly kind: "not-found"; readonly orderId: string };

/** Thrown when a required relationship of an existing order cannot resolve. */
export class OrderDetailModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderDetailModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
import type {
  Organization,
  Facility,
  Department,
  Order,
  OrderedTest,
  Specimen,
  Aliquot,
  WorkItem,
  Result,
  DemoPatient,
  Client,
  ReferringProvider,
  CollectionSite,
  StaffUser,
  TestDefinition,
} from "../../../../domain/index.js";

/** Injected source collections. Assembled by the demo adapter. */
export interface OrderDetailSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly orders: readonly Order[];
  readonly orderedTests: readonly OrderedTest[];
  readonly specimens: readonly Specimen[];
  readonly aliquots: readonly Aliquot[];
  readonly workItems: readonly WorkItem[];
  readonly results: readonly Result[];
  readonly demoPatients: readonly DemoPatient[];
  readonly clients: readonly Client[];
  readonly referringProviders: readonly ReferringProvider[];
  readonly collectionSites: readonly CollectionSite[];
  readonly staffUsers: readonly StaffUser[];
  readonly testDefinitions: readonly TestDefinition[];
}
