/**
 * Test catalog contracts: test definitions, panels, and reference ranges.
 *
 * Reference ranges are **demonstration presentation contracts only**. The domain
 * implements no medical interpretation and calculates no diagnoses; a result's
 * interpretation is stored data (see results.ts), never derived here.
 */
import { z } from "zod";
import {
  TestDefinitionIdSchema,
  TestPanelIdSchema,
  ReferenceRangeIdSchema,
  DepartmentIdSchema,
} from "../common/ids.js";
import {
  DisplayNameSchema,
  TestCodeSchema,
  UnitSchema,
  RangeBoundarySchema,
  MinutesSchema,
  ActiveFlagSchema,
} from "../common/primitives.js";

/** Specimen types a test may require. */
export const SPECIMEN_TYPE_VALUES = [
  "whole-blood",
  "serum",
  "plasma",
  "urine",
  "swab",
  "tissue",
  "csf",
] as const;
export const SpecimenTypeSchema = z.enum(SPECIMEN_TYPE_VALUES);
export type SpecimenType = z.infer<typeof SpecimenTypeSchema>;

/** The kind of value a test produces. */
export const RESULT_KIND_VALUES = [
  "numeric",
  "textual",
  "qualitative",
] as const;
export const ResultKindSchema = z.enum(RESULT_KIND_VALUES);
export type ResultKind = z.infer<typeof ResultKindSchema>;

export const TestDefinitionSchema = z.object({
  id: TestDefinitionIdSchema,
  code: TestCodeSchema,
  name: DisplayNameSchema,
  shortName: z.string().trim().min(1).max(40),
  departmentId: DepartmentIdSchema,
  specimenTypes: z.array(SpecimenTypeSchema).min(1),
  resultKind: ResultKindSchema,
  /** Present for numeric tests. */
  defaultUnit: UnitSchema.optional(),
  /** Turnaround target in whole minutes. */
  turnaroundTargetMinutes: MinutesSchema,
  active: ActiveFlagSchema,
});
export type TestDefinition = z.infer<typeof TestDefinitionSchema>;

export const TestPanelSchema = z.object({
  id: TestPanelIdSchema,
  code: TestCodeSchema,
  name: DisplayNameSchema,
  testDefinitionIds: z.array(TestDefinitionIdSchema).min(1),
  /** Optional department constraint when a panel is department-scoped. */
  departmentId: DepartmentIdSchema.optional(),
  active: ActiveFlagSchema,
});
export type TestPanel = z.infer<typeof TestPanelSchema>;

/** Conservative demographic applicability for a reference range. */
export const REFERENCE_APPLICABILITY_SEX_VALUES = [
  "any",
  "female",
  "male",
] as const;
export const ReferenceApplicabilitySexSchema = z.enum(
  REFERENCE_APPLICABILITY_SEX_VALUES,
);
export type ReferenceApplicabilitySex = z.infer<
  typeof ReferenceApplicabilitySexSchema
>;

export const ReferenceRangeSchema = z.object({
  id: ReferenceRangeIdSchema,
  testDefinitionId: TestDefinitionIdSchema,
  /** Conservative applicability: sex + optional age bounds (years). */
  applicabilitySex: ReferenceApplicabilitySexSchema,
  ageMinYears: z.number().int().nonnegative().optional(),
  ageMaxYears: z.number().int().nonnegative().optional(),
  /** Numeric bounds when applicable. */
  lowerBound: RangeBoundarySchema.optional(),
  upperBound: RangeBoundarySchema.optional(),
  unit: UnitSchema.optional(),
  /** Human-facing display text, e.g. "13.5–17.5 g/dL" or "Negative". */
  displayText: DisplayNameSchema,
  /** Optional critical bounds for the stored-interpretation demonstration. */
  criticalLowerBound: RangeBoundarySchema.optional(),
  criticalUpperBound: RangeBoundarySchema.optional(),
  active: ActiveFlagSchema,
});
export type ReferenceRange = z.infer<typeof ReferenceRangeSchema>;
