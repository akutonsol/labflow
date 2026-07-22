/**
 * Result Entry Workbench — pure, read-only, presentation-ready contracts.
 *
 * A **work-item-centered** view model for a frontend-only result-entry
 * demonstration. It resolves one work item's stored context (test, specimen,
 * order, fictional patient, routing, optional equipment) plus, when present, the
 * **stored fictional result** (value + interpretation + status + timestamps).
 * This route is authorized to show stored result values (like the Registry), but
 * the workbench **creates and modifies nothing**. Privacy-conscious (a fictional
 * patient display name + demo id only). A reference range is projected only when
 * stored AND demographically neutral. No React/CSS/colors/icons; entity types are
 * imported type-only so no Zod reaches a browser bundle.
 */
import type {
  ResultValue,
  ResultStatus,
  ResultInterpretation,
  OrderPriority,
  SpecimenStatus,
  SpecimenIntegrity,
  WorkItemStatus,
  EquipmentStatus,
  OperationalException,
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
  Equipment,
  Result,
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

/** Header identity for the workbench. */
export interface WorkbenchIdentity {
  readonly workItemId: string;
  readonly workItemStatus: WorkItemStatus;
  readonly testCode: string;
  readonly testName: string;
  readonly priority: OrderPriority;
  readonly accessionNumber: string;
  readonly operationalException: OperationalException | null;
  readonly operationalExceptionLabel: string | null;
}

/** Restrained read-only context for one work item (stored facts only). */
export interface WorkbenchContext {
  readonly workItemId: string;
  readonly workItemStatus: WorkItemStatus;
  readonly orderedTestId: string;
  readonly orderedTestStatus: WorkItemStatus;
  readonly testCode: string;
  readonly testName: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  readonly facilityName: string;
  readonly collectionSiteName: string;
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly specimenTypeLabel: string;
  readonly specimenStatus: SpecimenStatus;
  readonly integrity: SpecimenIntegrity;
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  readonly demoPatientId: string;
  readonly patientDisplayName: string;
  readonly equipmentName: string | null;
  readonly equipmentStatus: EquipmentStatus | null;
  readonly operationalExceptionLabel: string | null;
  /** Stored, demographically-neutral reference-range display text, or null. */
  readonly referenceRangeDisplay: string | null;
  /** Stored default unit from the test definition, for draft initialization. */
  readonly defaultUnit: string | null;
}

/**
 * The stored fictional result baseline (read-only). Present only when a result
 * is stored for this work item. This route shows the stored value verbatim; the
 * workbench never mutates it.
 */
export interface WorkbenchExistingResult {
  readonly resultId: string;
  readonly value: ResultValue;
  readonly valueKind: ResultValue["kind"];
  readonly valueUnit: string | null;
  readonly interpretation: ResultInterpretation;
  readonly status: ResultStatus;
  readonly enteredAt: string | null;
  readonly verifiedAt: string | null;
  readonly releasedAt: string | null;
  readonly amendedAt: string | null;
}

/** The full, presentation-ready workbench view model. */
export interface ResultWorkbenchModel {
  readonly identity: WorkbenchIdentity;
  readonly context: WorkbenchContext;
  readonly existingResult: WorkbenchExistingResult | null;
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Lookup result: found or an intentional not-found (never a fabricated item). */
export type ResultWorkbenchLookup =
  | { readonly kind: "found"; readonly model: ResultWorkbenchModel }
  | { readonly kind: "not-found"; readonly workItemId: string };

/** Thrown when a required work-item relationship cannot resolve. */
export class ResultWorkbenchModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResultWorkbenchModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface ResultWorkbenchSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly workItems: readonly WorkItem[];
  readonly orderedTests: readonly OrderedTest[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly specimens: readonly Specimen[];
  readonly orders: readonly Order[];
  readonly demoPatients: readonly DemoPatient[];
  readonly facilities: readonly Facility[];
  readonly collectionSites: readonly {
    readonly id: string;
    readonly name: string;
  }[];
  readonly equipment: readonly Equipment[];
  readonly results: readonly Result[];
  readonly referenceRanges: readonly ReferenceRange[];
}
