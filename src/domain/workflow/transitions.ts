/**
 * Allowed demonstration transitions, frozen from docs/WORKFLOW_STATES.md.
 *
 * This is **metadata, not execution**: `getAllowedTransitions` describes what the
 * documentation permits; it never mutates state, performs a transition, or
 * implies a transition is clinically authorized. Presentation-only status flows
 * are marked on each status's metadata (`presentationOnlyTransition`).
 */
import type { z } from "zod";
import {
  OrderStatusSchema,
  SpecimenStatusSchema,
  WorkItemStatusSchema,
  ResultStatusSchema,
  QualityControlStatusSchema,
  EquipmentStatusSchema,
  InventoryStatusSchema,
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
  readonly schema: z.ZodType<S>;
  readonly values: readonly S[];
  readonly metadata: Readonly<Record<S, WorkflowStatusMeta<S>>>;
  readonly transitions: TransitionMap<S>;
}

function contract<S extends string>(
  name: string,
  schema: z.ZodType<S>,
  metadata: Readonly<Record<S, WorkflowStatusMeta<S>>>,
  transitions: TransitionMap<S>,
): WorkflowContract<S> {
  return {
    name,
    schema,
    values: Object.keys(metadata) as S[],
    metadata,
    transitions,
  };
}

/** Registry of every workflow, keyed by a stable name. */
export const WORKFLOWS = {
  order: contract(
    "order",
    OrderStatusSchema,
    ORDER_STATUS_METADATA,
    ORDER_STATUS_TRANSITIONS,
  ),
  specimen: contract(
    "specimen",
    SpecimenStatusSchema,
    SPECIMEN_STATUS_METADATA,
    SPECIMEN_STATUS_TRANSITIONS,
  ),
  workItem: contract(
    "workItem",
    WorkItemStatusSchema,
    WORK_ITEM_STATUS_METADATA,
    WORK_ITEM_STATUS_TRANSITIONS,
  ),
  result: contract(
    "result",
    ResultStatusSchema,
    RESULT_STATUS_METADATA,
    RESULT_STATUS_TRANSITIONS,
  ),
  qualityControl: contract(
    "qualityControl",
    QualityControlStatusSchema,
    QUALITY_CONTROL_STATUS_METADATA,
    QUALITY_CONTROL_STATUS_TRANSITIONS,
  ),
  equipment: contract(
    "equipment",
    EquipmentStatusSchema,
    EQUIPMENT_STATUS_METADATA,
    EQUIPMENT_STATUS_TRANSITIONS,
  ),
  inventory: contract(
    "inventory",
    InventoryStatusSchema,
    INVENTORY_STATUS_METADATA,
    INVENTORY_STATUS_TRANSITIONS,
  ),
} as const;

export type WorkflowName = keyof typeof WORKFLOWS;

/**
 * The documented target states reachable from `status` in `workflow`.
 *
 * Describes possibilities only — it does not transition anything. Unknown input
 * is rejected at the schema boundary (`schema.parse` throws a ZodError).
 */
export function getAllowedTransitions(
  workflow: WorkflowName,
  status: string,
): readonly string[] {
  const wf = WORKFLOWS[workflow];
  const parsed = wf.schema.parse(status) as string;
  const targets = (wf.transitions as Record<string, readonly string[]>)[parsed];
  return targets ?? [];
}
