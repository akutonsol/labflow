/**
 * Canonical workflow status values + typed metadata.
 *
 * Machine values are frozen by docs/WORKFLOW_STATES.md and must match it exactly
 * (a test enforces this). `tone` uses the constrained vocabulary in
 * `metadata.ts`; the concrete lab token (status-in-progress, status-pending, …)
 * is chosen by the Phase 1C StatusBadge from the status value + tone.
 *
 * `presentationOnlyTransition` mirrors the per-machine notes in the doc:
 * Result / Equipment / Inventory transitions are presentation-only; QC review
 * (`under-review`) is presentation-only; Order / Specimen / Work-item flows are
 * interactive demonstrations.
 */
import { z } from "zod";
import type { WorkflowStatusMeta } from "./metadata.js";

/* --------------------------------------------------------------- order ---- */
export const ORDER_STATUS_VALUES = [
  "draft",
  "received",
  "in-progress",
  "completed",
  "cancelled",
] as const;
export const OrderStatusSchema = z.enum(ORDER_STATUS_VALUES);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const ORDER_STATUS_METADATA: Readonly<
  Record<OrderStatus, WorkflowStatusMeta<OrderStatus>>
> = {
  draft: {
    value: "draft",
    label: "Draft",
    description: "Being created, not submitted.",
    tone: "neutral",
    terminal: false,
    presentationOnlyTransition: false,
  },
  received: {
    value: "received",
    label: "Received",
    description: "Submitted and accepted into the lab.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: false,
  },
  "in-progress": {
    value: "in-progress",
    label: "In progress",
    description: "Specimens and tests are being worked.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: false,
  },
  completed: {
    value: "completed",
    label: "Completed",
    description: "All work done or released.",
    tone: "success",
    terminal: true,
    presentationOnlyTransition: false,
  },
  cancelled: {
    value: "cancelled",
    label: "Cancelled",
    description: "Order withdrawn.",
    tone: "neutral",
    terminal: true,
    presentationOnlyTransition: false,
  },
};

/* ------------------------------------------------------------- specimen --- */
export const SPECIMEN_STATUS_VALUES = [
  "expected",
  "collected",
  "received",
  "accessioned",
  "in-processing",
  "completed",
  "rejected",
] as const;
export const SpecimenStatusSchema = z.enum(SPECIMEN_STATUS_VALUES);
export type SpecimenStatus = z.infer<typeof SpecimenStatusSchema>;

export const SPECIMEN_STATUS_METADATA: Readonly<
  Record<SpecimenStatus, WorkflowStatusMeta<SpecimenStatus>>
> = {
  expected: {
    value: "expected",
    label: "Expected",
    description: "Ordered, not yet collected.",
    tone: "neutral",
    terminal: false,
    presentationOnlyTransition: false,
  },
  collected: {
    value: "collected",
    label: "Collected",
    description: "Drawn at a collection site.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: false,
  },
  received: {
    value: "received",
    label: "Received",
    description: "Arrived at the lab.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: false,
  },
  accessioned: {
    value: "accessioned",
    label: "Accessioned",
    description: "Registered with an accession number.",
    tone: "brand",
    terminal: false,
    presentationOnlyTransition: false,
  },
  "in-processing": {
    value: "in-processing",
    label: "In processing",
    description: "Aliquoted or on the bench.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: false,
  },
  completed: {
    value: "completed",
    label: "Completed",
    description: "All tests done.",
    tone: "success",
    terminal: true,
    presentationOnlyTransition: false,
  },
  rejected: {
    value: "rejected",
    label: "Rejected",
    description: "Unusable — see integrity.",
    tone: "danger",
    terminal: true,
    presentationOnlyTransition: false,
  },
};

/* ------------------------------------------------------------ work item --- */
export const WORK_ITEM_STATUS_VALUES = [
  "queued",
  "assigned",
  "in-progress",
  "awaiting-review",
  "completed",
  "blocked",
] as const;
export const WorkItemStatusSchema = z.enum(WORK_ITEM_STATUS_VALUES);
export type WorkItemStatus = z.infer<typeof WorkItemStatusSchema>;

export const WORK_ITEM_STATUS_METADATA: Readonly<
  Record<WorkItemStatus, WorkflowStatusMeta<WorkItemStatus>>
> = {
  queued: {
    value: "queued",
    label: "Queued",
    description: "Waiting in a work queue.",
    tone: "neutral",
    terminal: false,
    presentationOnlyTransition: false,
  },
  assigned: {
    value: "assigned",
    label: "Assigned",
    description: "Claimed by a scientist.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: false,
  },
  "in-progress": {
    value: "in-progress",
    label: "In progress",
    description: "Being performed.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: false,
  },
  "awaiting-review": {
    value: "awaiting-review",
    label: "Awaiting review",
    description: "Result entered, needs a check.",
    tone: "warning",
    terminal: false,
    presentationOnlyTransition: false,
  },
  completed: {
    value: "completed",
    label: "Completed",
    description: "Reviewed / verified.",
    tone: "success",
    terminal: true,
    presentationOnlyTransition: false,
  },
  blocked: {
    value: "blocked",
    label: "Blocked",
    description: "Held (QC, instrument, or recollection).",
    tone: "danger",
    terminal: false,
    presentationOnlyTransition: false,
  },
};

/* --------------------------------------------------------------- result --- */
export const RESULT_STATUS_VALUES = [
  "pending",
  "preliminary",
  "awaiting-review",
  "verified",
  "released",
  "amended",
] as const;
export const ResultStatusSchema = z.enum(RESULT_STATUS_VALUES);
export type ResultStatus = z.infer<typeof ResultStatusSchema>;

export const RESULT_STATUS_METADATA: Readonly<
  Record<ResultStatus, WorkflowStatusMeta<ResultStatus>>
> = {
  pending: {
    value: "pending",
    label: "Pending",
    description: "No value yet.",
    tone: "neutral",
    terminal: false,
    presentationOnlyTransition: true,
  },
  preliminary: {
    value: "preliminary",
    label: "Preliminary",
    description: "Provisional value shown.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: true,
  },
  "awaiting-review": {
    value: "awaiting-review",
    label: "Awaiting review",
    description: "Entered, needs verification.",
    tone: "warning",
    terminal: false,
    presentationOnlyTransition: true,
  },
  verified: {
    value: "verified",
    label: "Verified",
    description: "Checked (presentation-only).",
    tone: "success",
    terminal: false,
    presentationOnlyTransition: true,
  },
  released: {
    value: "released",
    label: "Released",
    description: "On the report (presentation-only).",
    tone: "brand",
    terminal: false,
    presentationOnlyTransition: true,
  },
  amended: {
    value: "amended",
    label: "Amended",
    description: "Corrected after release.",
    tone: "warning",
    terminal: false,
    presentationOnlyTransition: true,
  },
};

/* ----------------------------------------------------- quality control ---- */
export const QUALITY_CONTROL_STATUS_VALUES = [
  "scheduled",
  "in-progress",
  "passed",
  "warning",
  "failed",
  "under-review",
] as const;
export const QualityControlStatusSchema = z.enum(QUALITY_CONTROL_STATUS_VALUES);
export type QualityControlStatus = z.infer<typeof QualityControlStatusSchema>;

export const QUALITY_CONTROL_STATUS_METADATA: Readonly<
  Record<QualityControlStatus, WorkflowStatusMeta<QualityControlStatus>>
> = {
  scheduled: {
    value: "scheduled",
    label: "Scheduled",
    description: "Planned QC run.",
    tone: "neutral",
    terminal: false,
    presentationOnlyTransition: false,
  },
  "in-progress": {
    value: "in-progress",
    label: "In progress",
    description: "Running.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: false,
  },
  passed: {
    value: "passed",
    label: "Passed",
    description: "Within control limits.",
    tone: "success",
    terminal: true,
    presentationOnlyTransition: false,
  },
  warning: {
    value: "warning",
    label: "Warning",
    description: "Within warning limits.",
    tone: "warning",
    terminal: false,
    presentationOnlyTransition: false,
  },
  failed: {
    value: "failed",
    label: "Failed",
    description: "Out of control limits.",
    tone: "danger",
    terminal: false,
    presentationOnlyTransition: false,
  },
  "under-review": {
    value: "under-review",
    label: "Under review",
    description: "Being investigated (presentation-only).",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: true,
  },
};

/* ------------------------------------------------------------ equipment --- */
export const EQUIPMENT_STATUS_VALUES = [
  "online",
  "busy",
  "maintenance",
  "warning",
  "offline",
] as const;
export const EquipmentStatusSchema = z.enum(EQUIPMENT_STATUS_VALUES);
export type EquipmentStatus = z.infer<typeof EquipmentStatusSchema>;

export const EQUIPMENT_STATUS_METADATA: Readonly<
  Record<EquipmentStatus, WorkflowStatusMeta<EquipmentStatus>>
> = {
  online: {
    value: "online",
    label: "Online",
    description: "Ready.",
    tone: "success",
    terminal: false,
    presentationOnlyTransition: true,
  },
  busy: {
    value: "busy",
    label: "Busy",
    description: "Actively processing.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: true,
  },
  maintenance: {
    value: "maintenance",
    label: "Maintenance",
    description: "Scheduled service.",
    tone: "warning",
    terminal: false,
    presentationOnlyTransition: true,
  },
  warning: {
    value: "warning",
    label: "Warning",
    description: "Needs attention.",
    tone: "warning",
    terminal: false,
    presentationOnlyTransition: true,
  },
  offline: {
    value: "offline",
    label: "Offline",
    description: "Not available.",
    tone: "neutral",
    terminal: false,
    presentationOnlyTransition: true,
  },
};

/* ------------------------------------------------------------ inventory --- */
export const INVENTORY_STATUS_VALUES = [
  "in-stock",
  "low-stock",
  "expiring",
  "expired",
  "out-of-stock",
  "quarantined",
] as const;
export const InventoryStatusSchema = z.enum(INVENTORY_STATUS_VALUES);
export type InventoryStatus = z.infer<typeof InventoryStatusSchema>;

export const INVENTORY_STATUS_METADATA: Readonly<
  Record<InventoryStatus, WorkflowStatusMeta<InventoryStatus>>
> = {
  "in-stock": {
    value: "in-stock",
    label: "In stock",
    description: "Adequate quantity.",
    tone: "success",
    terminal: false,
    presentationOnlyTransition: true,
  },
  "low-stock": {
    value: "low-stock",
    label: "Low stock",
    description: "Below reorder point.",
    tone: "warning",
    terminal: false,
    presentationOnlyTransition: true,
  },
  expiring: {
    value: "expiring",
    label: "Expiring soon",
    description: "Near expiry.",
    tone: "warning",
    terminal: false,
    presentationOnlyTransition: true,
  },
  expired: {
    value: "expired",
    label: "Expired",
    description: "Past expiry.",
    tone: "danger",
    terminal: false,
    presentationOnlyTransition: true,
  },
  "out-of-stock": {
    value: "out-of-stock",
    label: "Out of stock",
    description: "None available.",
    tone: "danger",
    terminal: false,
    presentationOnlyTransition: true,
  },
  quarantined: {
    value: "quarantined",
    label: "Quarantined",
    description: "Held from use.",
    tone: "info",
    terminal: false,
    presentationOnlyTransition: true,
  },
};
