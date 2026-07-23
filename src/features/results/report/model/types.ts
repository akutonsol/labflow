/**
 * Order Result Report Preview — pure, read-only, presentation-ready contracts.
 *
 * An **order-centered** preview that arranges stored fictional results in a
 * printable report layout. It generates, signs, authorizes, delivers, persists,
 * and validates **nothing**. When a stored `Report` exists for the order its
 * stored metadata is shown; otherwise a derived visual preview is assembled and
 * clearly labelled as such (no `Report` record is fabricated). Privacy-conscious
 * (a fictional patient display name + demo id only — no DOB/sex/MRN/contact/
 * diagnosis). Interpretation is copied from storage, never derived; a reference
 * range is shown only when stored AND demographically neutral. No React/CSS/
 * colors/icons; entity types are imported type-only.
 */
import type {
  ResultValue,
  ResultStatus,
  ResultInterpretation,
  OrderPriority,
  OrderStatus,
  SpecimenStatus,
} from "../../../../domain/definitions.js";
import type {
  Organization,
  Facility,
  Department,
  Order,
  OrderedTest,
  TestDefinition,
  Specimen,
  DemoPatient,
  Client,
  ReferringProvider,
  Result,
  Report,
  ReferenceRange,
  SpecimenType,
  ContainerType,
} from "../../../../domain/index.js";

export type {
  ResultValue,
  ResultStatus,
  ResultInterpretation,
  OrderPriority,
  OrderStatus,
} from "../../../../domain/definitions.js";

/** Human labels for stored specimen-type / container codes (display text only). */
export const SPECIMEN_TYPE_LABELS: Record<SpecimenType, string> = {
  "whole-blood": "Whole blood",
  serum: "Serum",
  plasma: "Plasma",
  urine: "Urine",
  swab: "Swab",
  tissue: "Tissue",
  csf: "CSF",
};
export const CONTAINER_TYPE_LABELS: Record<ContainerType, string> = {
  "edta-tube": "EDTA tube",
  sst: "SST",
  "sodium-citrate": "Sodium citrate",
  "sterile-container": "Sterile container",
  "swab-transport": "Swab transport",
  slide: "Slide",
};

/**
 * How the preview relates to a stored `Report`:
 * - `stored-report`  — a stored fictional `Report` exists; its metadata is shown.
 * - `derived-preview`— the order has results but NO stored Report; a visual
 *   preview is assembled and labelled as such (no Report is fabricated).
 * - `empty`          — the order has no results; an honest empty preview is shown.
 */
export type ReportPreviewSourceKind =
  "stored-report" | "derived-preview" | "empty";

/** Stored fictional report metadata (present only in the `stored-report` case). */
export interface StoredReportMeta {
  readonly reportId: string;
  readonly status:
    ResultStatus | "draft" | "generated" | "released" | "amended";
  readonly statusLabel: string;
  readonly generatedAt: string | null;
  readonly releasedAt: string | null;
  readonly version: number;
}

/** One result row in a specimen section. Stored fields only; no derived data. */
export interface ReportResultRow {
  readonly resultId: string;
  readonly testCode: string;
  readonly testName: string;
  readonly value: ResultValue;
  readonly valueKind: ResultValue["kind"];
  readonly valueUnit: string | null;
  readonly interpretation: ResultInterpretation;
  readonly interpretationLabel: string;
  readonly status: ResultStatus;
  readonly statusLabel: string;
  /** True when the stored result status is `released`. */
  readonly isReleased: boolean;
  /** Most appropriate stored timestamp: released → verified → entered. */
  readonly reportedAt: string | null;
  /** Stored, demographically-neutral reference-range display text, or null. */
  readonly referenceRangeDisplay: string | null;
}

/** A specimen grouping with its result rows. */
export interface ReportSpecimenSection {
  readonly specimenId: string;
  readonly accessionNumber: string;
  readonly specimenTypeLabel: string;
  readonly containerTypeLabel: string;
  readonly status: SpecimenStatus;
  readonly collectedAt: string | null;
  readonly receivedAt: string | null;
  readonly departmentName: string | null;
  readonly rows: readonly ReportResultRow[];
}

/** Order + fictional patient + client/provider context (no sensitive fields). */
export interface ReportOrderContext {
  readonly orderId: string;
  readonly orderNumber: string;
  readonly priority: OrderPriority;
  readonly status: OrderStatus;
  readonly orderedAt: string | null;
  readonly collectedAt: string | null;
  readonly receivedAt: string | null;
  readonly demoPatientId: string;
  readonly patientDisplayName: string;
  readonly clientName: string | null;
  readonly providerName: string | null;
  readonly providerCredentials: string | null;
  readonly collectionSiteName: string | null;
}

/** Facility (destination) presentation context — stored fictional address only. */
export interface ReportFacilityContext {
  readonly organizationName: string;
  readonly facilityName: string;
  readonly facilityCode: string;
  readonly addressLines: readonly string[];
}

/** The full, presentation-ready report preview view model. */
export interface ReportPreviewModel {
  readonly source: ReportPreviewSourceKind;
  readonly order: ReportOrderContext;
  readonly facility: ReportFacilityContext;
  readonly departments: readonly string[];
  readonly specimens: readonly ReportSpecimenSection[];
  readonly report: StoredReportMeta | null;
  readonly resultCount: number;
  /** True when any included result's stored status is not `released`. */
  readonly hasUnreleasedResults: boolean;
  readonly meta: {
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Lookup result: found or an intentional not-found (never a fabricated order). */
export type ReportPreviewLookup =
  | { readonly kind: "found"; readonly model: ReportPreviewModel }
  | { readonly kind: "not-found"; readonly orderId: string };

/** Thrown when a required report/order relationship cannot resolve. */
export class ReportPreviewModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReportPreviewModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface ReportPreviewSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly orders: readonly Order[];
  readonly orderedTests: readonly OrderedTest[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly specimens: readonly Specimen[];
  readonly demoPatients: readonly DemoPatient[];
  readonly clients: readonly Client[];
  readonly referringProviders: readonly ReferringProvider[];
  readonly collectionSites: readonly {
    readonly id: string;
    readonly name: string;
  }[];
  readonly facilities: readonly Facility[];
  readonly results: readonly Result[];
  readonly reports: readonly Report[];
  readonly referenceRanges: readonly ReferenceRange[];
}
