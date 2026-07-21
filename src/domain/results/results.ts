/**
 * Result and report contracts.
 *
 * The result `value` is a discriminated union (numeric | textual | qualitative).
 * `interpretation` is **stored presentation data** — the domain never derives it
 * from the value and implements no clinical decision logic. Frontend schema
 * validation is data-shape validation, not clinical validation. Verification,
 * release, amend, and report generation are presentation-only.
 */
import { z } from "zod";
import {
  ResultIdSchema,
  ReportIdSchema,
  OrderIdSchema,
  OrderedTestIdSchema,
  WorkItemIdSchema,
  TestDefinitionIdSchema,
  SpecimenIdSchema,
  ReferenceRangeIdSchema,
  StaffUserIdSchema,
} from "../common/ids.js";
import {
  IsoDateTimeSchema,
  NumericValueSchema,
  TextualValueSchema,
  UnitSchema,
} from "../common/primitives.js";
import { ResultStatusSchema } from "../workflow/schemas.js";
import { ResultInterpretationSchema } from "../workflow/classificationSchemas.js";
import type { ResultValue } from "./resultValue.js";

/** Discriminated result value. `kind` selects numeric / textual / qualitative. */
export const ResultValueSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("numeric"),
    value: NumericValueSchema,
    unit: UnitSchema.optional(),
  }),
  z.object({
    kind: z.literal("textual"),
    value: TextualValueSchema,
  }),
  z.object({
    kind: z.literal("qualitative"),
    /** e.g. "Positive", "Negative", "Reactive", "Non-reactive". */
    value: z.string().trim().min(1).max(80),
  }),
]);

// The runtime schema and the lightweight `ResultValue` type must stay identical.
type _SchemaMatchesType =
  z.infer<typeof ResultValueSchema> extends ResultValue ? true : never;
type _TypeMatchesSchema =
  ResultValue extends z.infer<typeof ResultValueSchema> ? true : never;
const _resultValueContractCheck: [_SchemaMatchesType, _TypeMatchesSchema] = [
  true,
  true,
];
void _resultValueContractCheck;

export type { ResultValue } from "./resultValue.js";

export const ResultSchema = z.object({
  id: ResultIdSchema,
  orderedTestId: OrderedTestIdSchema,
  workItemId: WorkItemIdSchema,
  testDefinitionId: TestDefinitionIdSchema,
  specimenId: SpecimenIdSchema,
  value: ResultValueSchema,
  unit: UnitSchema.optional(),
  referenceRangeId: ReferenceRangeIdSchema.optional(),
  /** Stored flag; NOT calculated from `value`. */
  interpretation: ResultInterpretationSchema,
  status: ResultStatusSchema,
  enteredAt: IsoDateTimeSchema.optional(),
  enteredById: StaffUserIdSchema.optional(),
  reviewedAt: IsoDateTimeSchema.optional(),
  reviewedById: StaffUserIdSchema.optional(),
  verifiedAt: IsoDateTimeSchema.optional(),
  verifiedById: StaffUserIdSchema.optional(),
  releasedAt: IsoDateTimeSchema.optional(),
  amendedAt: IsoDateTimeSchema.optional(),
  comment: z.string().trim().max(280).optional(),
});
export type Result = z.infer<typeof ResultSchema>;

/**
 * Local presentation sub-status for reports (not a frozen workflow machine).
 * Report generation and release are presentation-only.
 */
export const REPORT_STATUS_VALUES = [
  "draft",
  "generated",
  "released",
  "amended",
] as const;
export const ReportStatusSchema = z.enum(REPORT_STATUS_VALUES);
export type ReportStatus = z.infer<typeof ReportStatusSchema>;

export const ReportSchema = z.object({
  id: ReportIdSchema,
  orderId: OrderIdSchema,
  resultIds: z.array(ResultIdSchema),
  status: ReportStatusSchema,
  generatedAt: IsoDateTimeSchema.optional(),
  releasedAt: IsoDateTimeSchema.optional(),
  version: z.number().int().min(1),
  amendedFromReportId: ReportIdSchema.optional(),
});
export type Report = z.infer<typeof ReportSchema>;
