/**
 * Results Registry — pure, read-only, presentation-ready contracts.
 *
 * This is the **first** LabFlow surface authorized to display the fictional
 * `ResultValue` payloads withheld from Orders, Specimens, and Work Queues. It is
 * privacy-conscious (a fictional patient display name + demo id only), copies the
 * **stored** interpretation (never derives it from a value or reference range),
 * and withholds any reference range that would require unstored demographic
 * context to select. No React/CSS/colors/icons; entity types are imported
 * type-only so no Zod reaches a browser bundle.
 */
import type {
  ResultValue,
  ResultStatus,
  ResultInterpretation,
  OrderPriority,
  SpecimenStatus,
  WorkItemStatus,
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
  StaffUser,
  ReferenceRange,
  SpecimenType,
} from "../../../../domain/index.js";

export type {
  ResultValue,
  ResultStatus,
  ResultInterpretation,
  OrderPriority,
  SpecimenStatus,
  WorkItemStatus,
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

/** One row of the Results Registry. Presentation-ready, privacy-conscious. */
export interface ResultRow {
  // Result
  readonly resultId: string;
  readonly value: ResultValue; // stored union, passed verbatim to LaboratoryValue
  readonly valueKind: ResultValue["kind"];
  readonly valueUnit: string | null; // unit ?? value.unit (numeric only)
  /** Stored numeric value for numeric sorting only (never coerced from text). */
  readonly numericValue: number | null;
  readonly interpretation: ResultInterpretation; // STORED, never derived
  readonly status: ResultStatus;
  readonly enteredAt: string | null;
  readonly verifiedAt: string | null;
  readonly releasedAt: string | null;
  readonly amendedAt: string | null;
  // Staff (optional, stored only) — display name + role, never contact/bio.
  readonly enteredByName: string | null;
  readonly enteredByRole: string | null;
  readonly verifiedByName: string | null;
  readonly verifiedByRole: string | null;
  // Test
  readonly testDefinitionId: string;
  readonly testCode: string;
  readonly testName: string;
  // Ordered test
  readonly orderedTestId: string;
  readonly orderedTestStatus: WorkItemStatus;
  // Work item
  readonly workItemId: string;
  readonly workItemStatus: WorkItemStatus;
  // Specimen
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly specimenType: SpecimenType;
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
  /**
   * Stored applicable reference range display text, or `null` when it must be
   * withheld (no stored range, or a range whose selection would require unstored
   * demographic context — sex- or age-specific). Never invented, never used to
   * derive interpretation.
   */
  readonly referenceRangeDisplay: string | null;
  // Search (identifiers + relationship context ONLY — never result payload)
  readonly searchText: string;
}

/** Filter state for the registry. AND across categories; `all` = no restriction. */
export interface ResultsFilters {
  readonly search: string;
  readonly status: string; // "all" | ResultStatus
  readonly interpretation: string; // "all" | ResultInterpretation
  readonly department: string; // "all" | departmentId
  readonly priority: string; // "all" | OrderPriority
  readonly kind: string; // "all" | ResultValue kind
}

/** A department option for the filter select. */
export interface ResultsDepartmentOption {
  readonly id: string;
  readonly name: string;
}

/**
 * A restrained summary from stored result fields only.
 *
 * Lifecycle buckets map 1:1 to canonical `ResultStatus` values and **sum to the
 * total**: `pending` + `preliminary` + `awaitingReview` + `verified` + `released`
 * + `amended` = total. `flagged` and `critical` are **overlapping** stored-
 * interpretation subsets (documented in `filters.ts`), NOT lifecycle buckets. No
 * positivity rate / abnormality trend / turnaround / verification-compliance /
 * clinical-risk metric is ever calculated.
 */
export interface ResultsSummary {
  readonly total: number;
  readonly filtered: number;
  readonly isFiltered: boolean;
  readonly pending: number;
  readonly preliminary: number;
  readonly awaitingReview: number;
  readonly verified: number;
  readonly released: number;
  readonly amended: number;
  /** Stored interpretation ∈ {abnormal-low/high, critical-low/high, indeterminate}. */
  readonly flagged: number;
  /** Stored interpretation ∈ {critical-low, critical-high} (subset of flagged). */
  readonly critical: number;
}

/** The full, presentation-ready registry view model. */
export interface ResultsListModel {
  readonly rows: readonly ResultRow[];
  readonly departments: readonly ResultsDepartmentOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Thrown when a required result relationship cannot resolve. */
export class ResultsListModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResultsListModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface ResultsListSource {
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
  readonly staffUsers: readonly StaffUser[];
  readonly referenceRanges: readonly ReferenceRange[];
}
