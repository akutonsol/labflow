/**
 * Unified Work Queue — pure, read-only, presentation-ready contracts.
 *
 * A read-only projection of the fictional Northstar dataset. Privacy-conscious
 * (a fictional patient display name + demo id only) and **withholds result
 * values, units, reference ranges, and interpretation** — only result *workflow
 * status* is projected. No user attribution (`assignedUserId` is never exposed).
 * No React/CSS/colors/icons; entity types are imported type-only so no Zod
 * reaches a browser bundle.
 */
import type {
  WorkItemStatus,
  ResultStatus,
  EquipmentStatus,
  OrderPriority,
  SpecimenStatus,
  SpecimenIntegrity,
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
  SpecimenType,
} from "../../../../domain/index.js";

export type {
  WorkItemStatus,
  ResultStatus,
  EquipmentStatus,
  OrderPriority,
  OperationalException,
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

/** One row in the unified work queue. Presentation-ready, privacy-conscious. */
export interface WorkQueueRow {
  // Work item
  readonly workItemId: string;
  readonly workItemStatus: WorkItemStatus;
  readonly queuedAt: string | null;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly operationalException: OperationalException | null;
  readonly operationalExceptionLabel: string | null;
  // Ordered test
  readonly orderedTestId: string;
  readonly orderedTestStatus: WorkItemStatus;
  readonly testDefinitionId: string;
  readonly testCode: string;
  readonly testName: string;
  // Specimen
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly specimenType: SpecimenType;
  readonly specimenTypeLabel: string;
  readonly specimenStatus: SpecimenStatus;
  readonly integrity: SpecimenIntegrity;
  // Order
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  // Fictional patient
  readonly demoPatientId: string;
  readonly patientDisplayName: string;
  // Organization
  readonly destinationFacilityName: string;
  readonly departmentId: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  // Equipment (optional)
  readonly equipmentId: string | null;
  readonly equipmentName: string | null;
  readonly equipmentStatus: EquipmentStatus | null;
  // Result context (workflow status only — never a value)
  readonly hasResult: boolean;
  readonly resultStatus: ResultStatus | null;
  // Search
  readonly searchText: string;
}

/** Filter state for the work queue. AND across categories; `all` = no restriction. */
export interface WorkQueueFilters {
  readonly search: string;
  readonly status: string; // "all" | WorkItemStatus
  readonly department: string; // "all" | departmentId
  readonly priority: string; // "all" | OrderPriority
  readonly exception: string; // "all" | "any-exception" | "no-exception" | OperationalException
  readonly equipment: string; // "all" | "assigned" | "unassigned"
  readonly result: string; // "all" | "recorded" | "not-recorded"
}

/** A department option for the filter select. */
export interface WorkQueueDepartmentOption {
  readonly id: string;
  readonly name: string;
}

/**
 * A restrained summary from stored work-item fields only.
 *
 * Bucket → stored `WorkItemStatus` mapping (canonical statuses: queued,
 * assigned, in-progress, awaiting-review, completed, blocked):
 * - `queued`     = queued + assigned          (awaiting start)
 * - `inProgress` = in-progress + awaiting-review + blocked (active, not done)
 * - `completed`  = completed                  (terminal)
 * - `exception`  = a stored operationalException is present (orthogonal subset)
 *
 * No overdue/SLA/turnaround/capacity/urgency is ever calculated.
 */
export interface WorkQueueSummary {
  readonly total: number;
  readonly filtered: number;
  readonly isFiltered: boolean;
  readonly queued: number;
  readonly inProgress: number;
  readonly completed: number;
  readonly exception: number;
}

/** The full, presentation-ready work queue view model. */
export interface WorkQueueModel {
  readonly rows: readonly WorkQueueRow[];
  readonly departments: readonly WorkQueueDepartmentOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Thrown when a required work-item relationship cannot resolve. */
export class WorkQueueModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkQueueModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface WorkQueueSource {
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
  readonly equipment: readonly Equipment[];
  readonly results: readonly Result[];
}
