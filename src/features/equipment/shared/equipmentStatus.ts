/**
 * Canonical status helpers shared across the Equipment feature (registry + detail).
 * These centralize the **stored** status semantics so no sub-feature re-declares
 * them. **Nothing here calculates a readiness/uptime/utilization figure** — status
 * is authored/stored data; attention membership is decided ONLY by stored status.
 * Pure, React-free, Zod-free (imports the lightweight `domain/definitions`, never a
 * schema module).
 */
import {
  EQUIPMENT_STATUS_VALUES,
  type EquipmentStatus,
} from "../../../domain/definitions.js";

/**
 * Stored equipment statuses that receive **attention** treatment. Mirrors the
 * canonical definition used by the Operations Dashboard's equipment-attention
 * panel (`offline` / `warning` / `maintenance`). Membership is by stored status
 * ONLY — never derived from dates, QC, work, or the wall clock.
 */
export const EQUIPMENT_ATTENTION_STATUSES = [
  "offline",
  "warning",
  "maintenance",
] as const;
export type EquipmentAttentionStatus =
  (typeof EQUIPMENT_ATTENTION_STATUSES)[number];

const EQUIPMENT_ATTENTION_SET = new Set<EquipmentStatus>(
  EQUIPMENT_ATTENTION_STATUSES,
);

/** True when a stored equipment status is an attention status. */
export function isEquipmentAttentionStatus(status: EquipmentStatus): boolean {
  return EQUIPMENT_ATTENTION_SET.has(status);
}

/** Canonical equipment status display order (for deterministic sorting). */
export const EQUIPMENT_STATUS_ORDER: readonly EquipmentStatus[] =
  EQUIPMENT_STATUS_VALUES;

/**
 * Canonical stored work-item statuses treated as **active** (in the live pipeline):
 * non-terminal and not the `blocked` hold. Used ONLY to count related active work —
 * never to calculate workload, utilization, or capacity.
 */
export const ACTIVE_WORK_ITEM_STATUSES = [
  "queued",
  "assigned",
  "in-progress",
  "awaiting-review",
] as const;

const ACTIVE_WORK_SET = new Set<string>(ACTIVE_WORK_ITEM_STATUSES);

/** True when a stored work-item status is an active (in-pipeline) status. */
export function isActiveWorkItemStatus(status: string): boolean {
  return ACTIVE_WORK_SET.has(status);
}

/**
 * Stored QC statuses treated as **attention** for equipment QC context. Mirrors the
 * canonical Quality Control attention set (`warning` / `failed` / `under-review`);
 * duplicated here rather than imported to keep the Equipment feature decoupled from
 * the Quality Control feature. Membership is by stored QC status ONLY.
 */
export const QC_ATTENTION_STATUSES = [
  "warning",
  "failed",
  "under-review",
] as const;

const QC_ATTENTION_SET = new Set<string>(QC_ATTENTION_STATUSES);

/** True when a stored QC status is an attention status. */
export function isQcAttentionStatus(status: string): boolean {
  return QC_ATTENTION_SET.has(status);
}
