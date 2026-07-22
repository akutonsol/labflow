/**
 * Department work queue — pure, read-only, presentation-ready contracts. A
 * department-scoped projection built on the **shared** `WorkQueueRow` (never
 * rewritten). Privacy-conscious and result-value-free, exactly like the shared
 * row. No React/CSS/colors/icons; entity types are imported type-only.
 */
import type { EquipmentStatus } from "../../../../domain/definitions.js";
import type { WorkQueueRow } from "../../shared/model/index.js";

/** A referenced-equipment summary for the optional department-context section. */
export interface DepartmentEquipmentRef {
  readonly id: string;
  readonly name: string;
  readonly status: EquipmentStatus;
}

/** Restrained department context (stored/counted facts only). */
export interface DepartmentContext {
  readonly facilityName: string;
  readonly departmentCode: string;
  /** Distinct test definitions represented in this department's queue. */
  readonly representedTestCount: number;
  /** Equipment referenced by this department's work items, with stored status. */
  readonly equipment: readonly DepartmentEquipmentRef[];
  /** Count of work items with no assigned equipment. */
  readonly unassignedEquipmentCount: number;
}

/**
 * Department summary from stored department-scoped work items.
 *
 * Bucket → stored `WorkItemStatus` mapping (canonical statuses: queued,
 * assigned, in-progress, awaiting-review, completed, blocked):
 * - `activeWork`     = queued + assigned + in-progress
 * - `awaitingReview` = awaiting-review
 * - `blocked`        = blocked
 * - `completed`      = completed
 * (these four lifecycle buckets sum to `total`).
 * - `exception`      = a stored operationalException is present — an **overlapping**
 *   subset of the above, not an additional lifecycle bucket.
 *
 * No percentage/performance/lateness/productivity/workload/staffing is calculated.
 */
export interface DepartmentQueueSummary {
  readonly total: number;
  readonly filtered: number;
  readonly isFiltered: boolean;
  readonly activeWork: number;
  readonly awaitingReview: number;
  readonly blocked: number;
  readonly completed: number;
  readonly exception: number;
}

/** The full, presentation-ready department queue view model. */
export interface DepartmentQueueModel {
  readonly departmentId: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  readonly facilityName: string;
  readonly rows: readonly WorkQueueRow[];
  readonly context: DepartmentContext;
  readonly meta: {
    readonly organizationName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/**
 * Lookup result: found or an intentional not-found (an unknown department id is
 * distinct from corrupted relationship data, which throws instead).
 */
export type DepartmentQueueLookup =
  | { readonly kind: "found"; readonly model: DepartmentQueueModel }
  | { readonly kind: "not-found"; readonly departmentId: string };

/** Thrown when a required department relationship cannot resolve. */
export class DepartmentQueueModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DepartmentQueueModelError";
  }
}
