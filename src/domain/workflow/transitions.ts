/**
 * Allowed demonstration transitions, frozen from docs/WORKFLOW_STATES.md.
 * **Lightweight / Zod-free** — safe for presentation code.
 *
 * This is **metadata, not execution**: `getAllowedTransitions` describes what the
 * documentation permits; it never mutates state, performs a transition, or
 * implies a transition is clinically authorized. Unknown status input is rejected
 * by a membership check against the (single source of truth) value arrays — the
 * heavier Zod schemas remain the correct boundary when loading/replacing whole
 * datasets (`src/data/validation`).
 */
import {
  ORDER_STATUS_VALUES,
  SPECIMEN_STATUS_VALUES,
  WORK_ITEM_STATUS_VALUES,
  RESULT_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_VALUES,
  EQUIPMENT_STATUS_VALUES,
  INVENTORY_STATUS_VALUES,
  ORDER_STATUS_METADATA,
  SPECIMEN_STATUS_METADATA,
  WORK_ITEM_STATUS_METADATA,
  RESULT_STATUS_METADATA,
  QUALITY_CONTROL_STATUS_METADATA,
  EQUIPMENT_STATUS_METADATA,
  INVENTORY_STATUS_METADATA,
  type OrderStatus,
  type SpecimenStatus,
  type WorkItemStatus,
  type ResultStatus,
  type QualityControlStatus,
  type EquipmentStatus,
  type InventoryStatus,
} from "./statuses.js";
import type { WorkflowStatusMeta } from "./metadata.js";

type TransitionMap<S extends string> = Readonly<Record<S, readonly S[]>>;

export const ORDER_STATUS_TRANSITIONS: TransitionMap<OrderStatus> = {
  draft: ["received", "cancelled"],
  received: ["in-progress", "cancelled"],
  "in-progress": ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const SPECIMEN_STATUS_TRANSITIONS: TransitionMap<SpecimenStatus> = {
  expected: ["collected", "rejected"],
  collected: ["received", "rejected"],
  received: ["accessioned", "rejected"],
  accessioned: ["in-processing", "rejected"],
  "in-processing": ["completed", "rejected"],
  completed: [],
  rejected: [],
};

export const WORK_ITEM_STATUS_TRANSITIONS: TransitionMap<WorkItemStatus> = {
  queued: ["assigned", "blocked"],
  assigned: ["in-progress", "blocked"],
  "in-progress": ["awaiting-review", "blocked"],
  "awaiting-review": ["completed", "blocked"],
  completed: [],
  blocked: ["queued", "in-progress"],
};

export const RESULT_STATUS_TRANSITIONS: TransitionMap<ResultStatus> = {
  pending: ["preliminary", "awaiting-review"],
  preliminary: ["awaiting-review"],
  "awaiting-review": ["verified"],
  verified: ["released", "amended"],
  released: ["amended"],
  amended: ["released"],
};

export const QUALITY_CONTROL_STATUS_TRANSITIONS: TransitionMap<QualityControlStatus> =
  {
    scheduled: ["in-progress"],
    "in-progress": ["passed", "warning", "failed"],
    passed: [],
    warning: ["under-review", "passed", "failed"],
    failed: ["under-review"],
    "under-review": ["passed", "failed"],
  };

export const EQUIPMENT_STATUS_TRANSITIONS: TransitionMap<EquipmentStatus> = {
  online: ["busy", "maintenance", "warning", "offline"],
  busy: ["online", "warning", "offline"],
  maintenance: ["online", "offline"],
  warning: ["maintenance", "offline", "online"],
  offline: ["online", "maintenance"],
};

export const INVENTORY_STATUS_TRANSITIONS: TransitionMap<InventoryStatus> = {
  "in-stock": ["low-stock", "expiring", "quarantined"],
  "low-stock": ["in-stock", "out-of-stock", "expiring"],
  expiring: ["expired", "in-stock", "quarantined"],
  expired: ["quarantined", "out-of-stock"],
  "out-of-stock": ["in-stock"],
  quarantined: ["in-stock", "out-of-stock"],
};

interface WorkflowContract<S extends string> {
  readonly name: string;
  readonly values: readonly S[];
  readonly metadata: Readonly<Record<S, WorkflowStatusMeta<S>>>;
  readonly transitions: TransitionMap<S>;
}

function contract<S extends string>(
  name: string,
  metadata: Readonly<Record<S, WorkflowStatusMeta<S>>>,
  transitions: TransitionMap<S>,
): WorkflowContract<S> {
  return { name, values: Object.keys(metadata) as S[], metadata, transitions };
}

/** Registry of every workflow, keyed by a stable name. Zod-free. */
export const WORKFLOWS = {
  order: contract("order", ORDER_STATUS_METADATA, ORDER_STATUS_TRANSITIONS),
  specimen: contract(
    "specimen",
    SPECIMEN_STATUS_METADATA,
    SPECIMEN_STATUS_TRANSITIONS,
  ),
  workItem: contract(
    "workItem",
    WORK_ITEM_STATUS_METADATA,
    WORK_ITEM_STATUS_TRANSITIONS,
  ),
  result: contract("result", RESULT_STATUS_METADATA, RESULT_STATUS_TRANSITIONS),
  qualityControl: contract(
    "qualityControl",
    QUALITY_CONTROL_STATUS_METADATA,
    QUALITY_CONTROL_STATUS_TRANSITIONS,
  ),
  equipment: contract(
    "equipment",
    EQUIPMENT_STATUS_METADATA,
    EQUIPMENT_STATUS_TRANSITIONS,
  ),
  inventory: contract(
    "inventory",
    INVENTORY_STATUS_METADATA,
    INVENTORY_STATUS_TRANSITIONS,
  ),
} as const;

export type WorkflowName = keyof typeof WORKFLOWS;

/** Value sets for O(1) membership validation (mirror the value arrays). */
const VALUE_SETS: Record<WorkflowName, ReadonlySet<string>> = {
  order: new Set(ORDER_STATUS_VALUES),
  specimen: new Set(SPECIMEN_STATUS_VALUES),
  workItem: new Set(WORK_ITEM_STATUS_VALUES),
  result: new Set(RESULT_STATUS_VALUES),
  qualityControl: new Set(QUALITY_CONTROL_STATUS_VALUES),
  equipment: new Set(EQUIPMENT_STATUS_VALUES),
  inventory: new Set(INVENTORY_STATUS_VALUES),
};

/**
 * The documented target states reachable from `status` in `workflow`.
 *
 * Describes possibilities only — it does not transition anything. Unknown input
 * fails safely: it throws a plain `Error` rather than returning bogus data (no
 * Zod needed for this membership check).
 */
export function getAllowedTransitions(
  workflow: WorkflowName,
  status: string,
): readonly string[] {
  if (!VALUE_SETS[workflow].has(status)) {
    throw new Error(`Unknown ${workflow} status: "${status}"`);
  }
  const transitions = WORKFLOWS[workflow].transitions as Record<
    string,
    readonly string[]
  >;
  return transitions[status] ?? [];
}
