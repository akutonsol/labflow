/**
 * Runtime Zod schemas for the classification vocabularies (order priority,
 * specimen integrity, result interpretation, operational exception), built from
 * the lightweight value arrays in `classifications.ts`.
 *
 * Runtime-validation layer — imported by entity schemas / dataset validation.
 * Presentation code must NOT import this module.
 */
import { z } from "zod";
import {
  ORDER_PRIORITY_VALUES,
  SPECIMEN_INTEGRITY_VALUES,
  RESULT_INTERPRETATION_VALUES,
  OPERATIONAL_EXCEPTION_VALUES,
} from "./classifications.js";

export const OrderPrioritySchema = z.enum(ORDER_PRIORITY_VALUES);
export const SpecimenIntegritySchema = z.enum(SPECIMEN_INTEGRITY_VALUES);
export const ResultInterpretationSchema = z.enum(RESULT_INTERPRETATION_VALUES);
export const OperationalExceptionSchema = z.enum(OPERATIONAL_EXCEPTION_VALUES);
