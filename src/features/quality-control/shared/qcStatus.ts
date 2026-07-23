/**
 * Canonical QC status helpers shared across the Quality Control feature (overview
 * + runs registry). These centralize the **stored** status semantics so no
 * sub-feature re-declares them. **Nothing here calculates a QC outcome** — status
 * is authored/stored data; attention membership is decided ONLY by stored status
 * (never from a measured value, target text, equipment state, lot expiry,
 * timestamp, or warning text). Pure, React-free, Zod-free (imports the lightweight
 * `domain/definitions`, never a schema module).
 */
import {
  QUALITY_CONTROL_STATUS_VALUES,
  type QualityControlStatus,
} from "../../../domain/definitions.js";

/**
 * The stored QC statuses that receive **attention** treatment. Membership is by
 * stored status ONLY. Shared by the overview and the runs registry so the rule has
 * a single definition.
 */
export const QC_ATTENTION_STATUSES = [
  "warning",
  "failed",
  "under-review",
] as const;
export type QcAttentionStatus = (typeof QC_ATTENTION_STATUSES)[number];

const ATTENTION_SET = new Set<QualityControlStatus>(QC_ATTENTION_STATUSES);

/** True when a stored status is an attention status. Never derives from data. */
export function isAttentionStatus(status: QualityControlStatus): boolean {
  return ATTENTION_SET.has(status);
}

/**
 * Canonical lifecycle order for stored QC statuses (the frozen
 * `QUALITY_CONTROL_STATUS_VALUES` order). Used for deterministic status sorting
 * and stable summary display — not a severity ranking.
 */
export const QC_STATUS_SORT_ORDER: readonly QualityControlStatus[] =
  QUALITY_CONTROL_STATUS_VALUES;

/** Index of a stored status in the canonical lifecycle order. */
export function qcStatusRank(status: QualityControlStatus): number {
  return QC_STATUS_SORT_ORDER.indexOf(status);
}
