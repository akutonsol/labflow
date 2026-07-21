/**
 * Classification vocabularies: order priority, specimen integrity, result
 * interpretation, and operational exceptions — frozen from
 * docs/WORKFLOW_STATES.md (§8–11).
 *
 * `interpretation` values are **stored presentation data**, not calculated: the
 * domain never infers an interpretation from a numeric value and implements no
 * clinical decision logic. Each record carries a non-color `indicator` (abstract
 * icon key or flag glyph) so the UI never relies on color alone.
 */
import { z } from "zod";
import type { ClassificationMeta } from "./metadata.js";

/* --------------------------------------------------------- order priority - */
export const ORDER_PRIORITY_VALUES = ["routine", "urgent", "stat"] as const;
export const OrderPrioritySchema = z.enum(ORDER_PRIORITY_VALUES);
export type OrderPriority = z.infer<typeof OrderPrioritySchema>;

export const ORDER_PRIORITY_METADATA: Readonly<
  Record<OrderPriority, ClassificationMeta<OrderPriority>>
> = {
  routine: {
    value: "routine",
    label: "Routine",
    description: "Standard handling.",
    tone: "neutral",
    indicator: "none",
    emphasis: "low",
  },
  urgent: {
    value: "urgent",
    label: "Urgent",
    description: "Expedited handling.",
    tone: "warning",
    indicator: "clock",
    emphasis: "medium",
  },
  stat: {
    value: "stat",
    label: "STAT",
    description: "Immediate handling.",
    tone: "danger",
    indicator: "alert",
    emphasis: "high",
  },
};

/* ----------------------------------------------------- specimen integrity - */
export const SPECIMEN_INTEGRITY_VALUES = [
  "acceptable",
  "hemolyzed",
  "clotted",
  "insufficient",
  "mislabeled",
  "leaking",
  "temperature-excursion",
] as const;
export const SpecimenIntegritySchema = z.enum(SPECIMEN_INTEGRITY_VALUES);
export type SpecimenIntegrity = z.infer<typeof SpecimenIntegritySchema>;

export const SPECIMEN_INTEGRITY_METADATA: Readonly<
  Record<SpecimenIntegrity, ClassificationMeta<SpecimenIntegrity>>
> = {
  acceptable: {
    value: "acceptable",
    label: "Acceptable",
    description: "Suitable for testing.",
    tone: "success",
    indicator: "check",
  },
  hemolyzed: {
    value: "hemolyzed",
    label: "Hemolyzed",
    description: "Red-cell breakdown present.",
    tone: "warning",
    indicator: "droplet",
  },
  clotted: {
    value: "clotted",
    label: "Clotted",
    description: "Clot present.",
    tone: "warning",
    indicator: "droplet",
  },
  insufficient: {
    value: "insufficient",
    label: "Insufficient (QNS)",
    description: "Quantity not sufficient.",
    tone: "warning",
    indicator: "beaker",
  },
  mislabeled: {
    value: "mislabeled",
    label: "Mislabeled",
    description: "Label discrepancy.",
    tone: "danger",
    indicator: "alert",
  },
  leaking: {
    value: "leaking",
    label: "Leaking",
    description: "Container compromised.",
    tone: "danger",
    indicator: "alert",
  },
  "temperature-excursion": {
    value: "temperature-excursion",
    label: "Temp excursion",
    description: "Out-of-range temperature exposure.",
    tone: "danger",
    indicator: "thermometer",
  },
};

/* ------------------------------------------------- result interpretation - */
export const RESULT_INTERPRETATION_VALUES = [
  "normal",
  "abnormal-low",
  "abnormal-high",
  "critical-low",
  "critical-high",
  "indeterminate",
  "not-applicable",
] as const;
export const ResultInterpretationSchema = z.enum(RESULT_INTERPRETATION_VALUES);
export type ResultInterpretation = z.infer<typeof ResultInterpretationSchema>;

export const RESULT_INTERPRETATION_METADATA: Readonly<
  Record<ResultInterpretation, ClassificationMeta<ResultInterpretation>>
> = {
  normal: {
    value: "normal",
    label: "Normal",
    description: "Within reference range (stored flag).",
    tone: "success",
    indicator: "none",
    emphasis: "low",
  },
  "abnormal-low": {
    value: "abnormal-low",
    label: "Low",
    description: "Below reference range (stored flag).",
    tone: "warning",
    indicator: "L",
    emphasis: "medium",
  },
  "abnormal-high": {
    value: "abnormal-high",
    label: "High",
    description: "Above reference range (stored flag).",
    tone: "warning",
    indicator: "H",
    emphasis: "medium",
  },
  "critical-low": {
    value: "critical-low",
    label: "Critical low",
    description: "In critical-low band (stored demonstration flag).",
    tone: "critical",
    indicator: "LL",
    emphasis: "high",
  },
  "critical-high": {
    value: "critical-high",
    label: "Critical high",
    description: "In critical-high band (stored demonstration flag).",
    tone: "critical",
    indicator: "HH",
    emphasis: "high",
  },
  indeterminate: {
    value: "indeterminate",
    label: "Indeterminate",
    description: "No clear interpretation (stored flag).",
    tone: "warning",
    indicator: "question",
    emphasis: "medium",
  },
  "not-applicable": {
    value: "not-applicable",
    label: "N/A",
    description: "Interpretation not applicable.",
    tone: "neutral",
    indicator: "dash",
    emphasis: "low",
  },
};

/* ---------------------------------------------------- operational exception */
export const OPERATIONAL_EXCEPTION_VALUES = [
  "delayed",
  "recollection-requested",
  "instrument-hold",
  "qc-hold",
  "manual-review-required",
] as const;
export const OperationalExceptionSchema = z.enum(OPERATIONAL_EXCEPTION_VALUES);
export type OperationalException = z.infer<typeof OperationalExceptionSchema>;

export const OPERATIONAL_EXCEPTION_METADATA: Readonly<
  Record<OperationalException, ClassificationMeta<OperationalException>>
> = {
  delayed: {
    value: "delayed",
    label: "Delayed",
    description: "Behind expected timing.",
    tone: "warning",
    indicator: "clock",
    emphasis: "medium",
  },
  "recollection-requested": {
    value: "recollection-requested",
    label: "Recollection requested",
    description: "A new specimen is needed.",
    tone: "warning",
    indicator: "repeat",
    emphasis: "medium",
  },
  "instrument-hold": {
    value: "instrument-hold",
    label: "Instrument hold",
    description: "Held on an instrument issue.",
    tone: "danger",
    indicator: "pause",
    emphasis: "high",
  },
  "qc-hold": {
    value: "qc-hold",
    label: "QC hold",
    description: "Held pending quality control.",
    tone: "danger",
    indicator: "shield-alert",
    emphasis: "high",
  },
  "manual-review-required": {
    value: "manual-review-required",
    label: "Manual review required",
    description: "Needs a manual check.",
    tone: "warning",
    indicator: "flag",
    emphasis: "medium",
  },
};
