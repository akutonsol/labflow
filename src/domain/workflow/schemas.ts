/**
 * Runtime Zod schemas for workflow statuses and the semantic tone/emphasis
 * vocabularies. **Built from the lightweight value arrays** (single source of
 * truth), so schema and union type can never drift.
 *
 * This is the runtime-validation layer: entity schemas and dataset validation
 * import these. Browser presentation code must NOT import this module — it uses
 * the lightweight definitions instead (see `src/domain/definitions.ts`).
 */
import { z } from "zod";
import {
  ORDER_STATUS_VALUES,
  SPECIMEN_STATUS_VALUES,
  WORK_ITEM_STATUS_VALUES,
  RESULT_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_VALUES,
  EQUIPMENT_STATUS_VALUES,
  INVENTORY_STATUS_VALUES,
} from "./statuses.js";
import { SEMANTIC_TONES, EMPHASIS_LEVELS } from "./metadata.js";

export const OrderStatusSchema = z.enum(ORDER_STATUS_VALUES);
export const SpecimenStatusSchema = z.enum(SPECIMEN_STATUS_VALUES);
export const WorkItemStatusSchema = z.enum(WORK_ITEM_STATUS_VALUES);
export const ResultStatusSchema = z.enum(RESULT_STATUS_VALUES);
export const QualityControlStatusSchema = z.enum(QUALITY_CONTROL_STATUS_VALUES);
export const EquipmentStatusSchema = z.enum(EQUIPMENT_STATUS_VALUES);
export const InventoryStatusSchema = z.enum(INVENTORY_STATUS_VALUES);

export const SemanticToneSchema = z.enum(SEMANTIC_TONES);
export const EmphasisSchema = z.enum(EMPHASIS_LEVELS);
