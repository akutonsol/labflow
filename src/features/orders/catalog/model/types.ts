/**
 * Test Catalog Browser — pure, presentation-ready view-model contracts.
 *
 * This is a **read-only** browser over the fictional Northstar catalog: test
 * definitions, panels, and reference ranges. Reference ranges are stored
 * **demonstration presentation data — not clinical reference data**; nothing here
 * interprets a result, compares against a range, derives criticality, or
 * recommends a test. No React/CSS/colors/icons; entity types are imported
 * type-only so no Zod reaches a browser bundle.
 */
import type {
  Organization,
  Facility,
  Department,
  TestDefinition,
  TestPanel,
  ReferenceRange,
  ResultKind,
  SpecimenType,
} from "../../../../domain/index.js";

// Re-export the entity types the UI needs so components depend only on the model.
export type { ResultKind, SpecimenType } from "../../../../domain/index.js";

/**
 * Result kinds the browser filters by. Kept as a local, **Zod-free** copy of the
 * domain enum so the model bundle carries no schema; `catalogModel.test.ts`
 * asserts this list matches the domain `RESULT_KIND_VALUES` (drift protection).
 */
export const CATALOG_RESULT_KIND_VALUES = [
  "numeric",
  "textual",
  "qualitative",
] as const;

export const RESULT_KIND_LABELS: Record<ResultKind, string> = {
  numeric: "Numeric",
  textual: "Textual",
  qualitative: "Qualitative",
};

/** Human labels for stored specimen-type codes (display text only). */
export const SPECIMEN_TYPE_LABELS: Record<SpecimenType, string> = {
  "whole-blood": "Whole blood",
  serum: "Serum",
  plasma: "Plasma",
  urine: "Urine",
  swab: "Swab",
  tissue: "Tissue",
  csf: "CSF",
};

/** The two views this screen offers. */
export const CATALOG_VIEW_VALUES = ["tests", "panels"] as const;
export type CatalogView = (typeof CATALOG_VIEW_VALUES)[number];

/** A laboratory department represented in the catalog. */
export interface CatalogDepartment {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly discipline: string;
}

/** A reference-range summary — stored fictional presentation data. */
export interface CatalogReferenceRange {
  readonly id: string;
  /** Applicability exactly as stored ("any" | "female" | "male"). */
  readonly applicabilitySex: string;
  readonly ageMinYears: number | null;
  readonly ageMaxYears: number | null;
  readonly lowerBound: number | null;
  readonly upperBound: number | null;
  readonly unit: string | null;
  readonly displayText: string;
  readonly criticalLowerBound: number | null;
  readonly criticalUpperBound: number | null;
  readonly active: boolean;
}

/** A panel this test belongs to (thin reference). */
export interface CatalogPanelRef {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

/** One test row — presentation-ready, with resolved relationships. */
export interface CatalogTestRow {
  readonly testDefinitionId: string;
  readonly code: string;
  readonly name: string;
  readonly shortName: string;
  readonly departmentId: string;
  readonly departmentCode: string;
  readonly departmentName: string;
  readonly specimenTypes: readonly string[];
  /** Human specimen summary, e.g. "Serum, Plasma". */
  readonly specimenSummary: string;
  readonly resultKind: ResultKind;
  readonly resultKindLabel: string;
  readonly defaultUnit: string | null;
  readonly turnaroundTargetMinutes: number;
  readonly active: boolean;
  readonly referenceRanges: readonly CatalogReferenceRange[];
  readonly panelMemberships: readonly CatalogPanelRef[];
  /** Precomputed lowercase haystack for deterministic search. */
  readonly searchText: string;
}

/** A resolved member test of a panel. */
export interface CatalogPanelMember {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly departmentName: string;
}

/** One panel row — presentation-ready, with resolved members. */
export interface CatalogPanelRow {
  readonly panelId: string;
  readonly code: string;
  readonly name: string;
  readonly members: readonly CatalogPanelMember[];
  readonly memberCount: number;
  /** Concise department summary, e.g. "Hematology" or "Multiple departments". */
  readonly departmentSummary: string;
  readonly active: boolean;
  /** Precomputed lowercase haystack for deterministic search. */
  readonly searchText: string;
}

/** Catalog-wide metadata for the summary line and context. */
export interface CatalogMeta {
  readonly organizationName: string;
  readonly facilityName: string;
  readonly dataContextLabel: string;
  readonly timezone: string;
  readonly totalTests: number;
  readonly totalPanels: number;
  readonly totalReferenceRanges: number;
  readonly departmentCount: number;
}

/** The full, presentation-ready catalog view model. */
export interface CatalogModel {
  readonly meta: CatalogMeta;
  readonly departments: readonly CatalogDepartment[];
  readonly tests: readonly CatalogTestRow[];
  readonly panels: readonly CatalogPanelRow[];
}

/** Catalog filter state (Tests view). Result kind + department + free search. */
export interface CatalogFilters {
  readonly search: string;
  readonly department: string; // "all" | departmentId
  readonly resultKind: string; // "all" | ResultKind
}

/** A restrained summary of catalog counts + current filtering. */
export interface CatalogSummary {
  readonly totalTests: number;
  readonly totalPanels: number;
  readonly departmentCount: number;
  readonly totalReferenceRanges: number;
  readonly filteredTests: number;
  readonly isFiltered: boolean;
}

/** Thrown when a required catalog relationship cannot resolve. */
export class CatalogModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CatalogModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface CatalogSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly testPanels: readonly TestPanel[];
  readonly referenceRanges: readonly ReferenceRange[];
}
