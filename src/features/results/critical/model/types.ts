/**
 * Critical Results workspace — pure, read-only, presentation-ready contracts.
 *
 * A specialized view of the fictional results whose **stored** interpretation is
 * `critical-low` or `critical-high`. Membership is determined ONLY by the stored
 * interpretation flag — never by the value, reference range, test, status, or
 * priority. This route shows stored result values (like the Registry) but
 * **acknowledges, notifies, records, and persists nothing**. Privacy-conscious (a
 * fictional patient display name + demo id only). A reference range is projected
 * only when stored AND demographically neutral. There is **no** stored
 * acknowledgment/notification/contact/communication state in the dataset, so it is
 * modelled as "not represented" — absence of data is not proof of a negative
 * clinical event. No React/CSS/colors/icons; entity types are imported type-only.
 */
import type {
  ResultValue,
  ResultStatus,
  OrderPriority,
  SpecimenStatus,
  WorkItemStatus,
  EquipmentStatus,
} from "../../../../domain/definitions.js";
import type {
  Organization,
  Facility,
  Department,
  Result,
  WorkItem,
  OrderedTest,
  TestDefinition,
  Specimen,
  Order,
  DemoPatient,
  Equipment,
  StaffUser,
  ReferenceRange,
  SpecimenType,
} from "../../../../domain/index.js";

export type {
  ResultValue,
  ResultStatus,
  ResultInterpretation,
  OrderPriority,
  WorkItemStatus,
} from "../../../../domain/definitions.js";

/** The stored interpretations that define critical-results membership. */
export const CRITICAL_INTERPRETATIONS = [
  "critical-low",
  "critical-high",
] as const;
export type CriticalInterpretation = (typeof CRITICAL_INTERPRETATIONS)[number];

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

/** One critical-result row. Presentation-ready, privacy-conscious. */
export interface CriticalResultRow {
  // Result
  readonly resultId: string;
  readonly value: ResultValue;
  readonly valueKind: ResultValue["kind"];
  readonly valueUnit: string | null;
  readonly interpretation: CriticalInterpretation; // STORED, never derived
  readonly interpretationLabel: string;
  readonly status: ResultStatus;
  readonly enteredAt: string | null;
  readonly verifiedAt: string | null;
  readonly releasedAt: string | null;
  readonly amendedAt: string | null;
  // Attribution (optional, stored only) — display name + role, never contact.
  readonly enteredByName: string | null;
  readonly enteredByRole: string | null;
  readonly verifiedByName: string | null;
  readonly verifiedByRole: string | null;
  // Test
  readonly testDefinitionId: string;
  readonly testCode: string;
  readonly testName: string;
  // Ordered test / work item
  readonly orderedTestId: string;
  readonly orderedTestStatus: WorkItemStatus;
  readonly workItemId: string;
  readonly workItemStatus: WorkItemStatus;
  // Specimen
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly specimenTypeLabel: string;
  readonly specimenStatus: SpecimenStatus;
  // Order
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  // Fictional patient
  readonly demoPatientId: string;
  readonly patientDisplayName: string;
  // Organization
  readonly departmentId: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  readonly facilityName: string;
  // Equipment (optional)
  readonly equipmentName: string | null;
  readonly equipmentStatus: EquipmentStatus | null;
  /** Stored, demographically-neutral reference-range display text, or null. */
  readonly referenceRangeDisplay: string | null;
}

/** Filter state. AND across categories; `all` = no restriction. No search. */
export interface CriticalResultsFilters {
  readonly interpretation: string; // "all" | CriticalInterpretation
  readonly department: string; // "all" | departmentId
  readonly status: string; // "all" | ResultStatus
}

/** A department option for the filter select (only departments with a critical row). */
export interface CriticalDepartmentOption {
  readonly id: string;
  readonly name: string;
}

/** The full, presentation-ready critical-results view model. */
export interface CriticalResultsModel {
  readonly rows: readonly CriticalResultRow[];
  readonly departments: readonly CriticalDepartmentOption[];
  /**
   * Whether the dataset stores any acknowledgment/notification/communication
   * state. It does not — so this is always `false`, and the UI states the status
   * is "not represented" (never "unacknowledged").
   */
  readonly acknowledgmentRepresented: false;
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Thrown when a required critical-result relationship cannot resolve. */
export class CriticalResultsModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CriticalResultsModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface CriticalResultsSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly results: readonly Result[];
  readonly workItems: readonly WorkItem[];
  readonly orderedTests: readonly OrderedTest[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly specimens: readonly Specimen[];
  readonly orders: readonly Order[];
  readonly demoPatients: readonly DemoPatient[];
  readonly facilities: readonly Facility[];
  readonly equipment: readonly Equipment[];
  readonly staffUsers: readonly StaffUser[];
  readonly referenceRanges: readonly ReferenceRange[];
}
