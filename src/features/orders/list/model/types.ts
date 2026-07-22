/**
 * Orders list — pure, presentation-ready view-model contracts.
 *
 * A row carries only what the list needs, chosen with **privacy-conscious**
 * intent: fictional display names and IDs, never patient address, contact
 * details, diagnoses, insurance, government identifiers, or clinical narrative.
 * No React, CSS, colors, or icons live here; entity types are imported
 * type-only so no Zod reaches a bundle.
 */
import type {
  OrderStatus,
  OrderPriority,
} from "../../../../domain/definitions.js";
import type {
  Order,
  OrderedTest,
  TestDefinition,
  Department,
  Specimen,
  DemoPatient,
  Client,
  ReferringProvider,
  CollectionSite,
  Organization,
  Facility,
} from "../../../../domain/index.js";

/** A department represented by an order's ordered tests. */
export interface OrderDepartmentRef {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

/** One row in the orders list. Presentation-ready, privacy-conscious. */
export interface OrderListRow {
  readonly orderId: string;
  readonly orderNumber: string;
  readonly patientId: string;
  readonly patientDisplayName: string;
  readonly clientId: string;
  readonly clientName: string;
  readonly providerId: string;
  readonly providerDisplayName: string;
  readonly collectionSiteId: string;
  readonly collectionSiteName: string;
  readonly priority: OrderPriority;
  readonly status: OrderStatus;
  readonly orderedAt: string;
  readonly collectedAt: string | null;
  readonly receivedAt: string | null;
  readonly orderedTestCount: number;
  readonly specimenCount: number;
  /** Specimens on this order that already have a stored received timestamp. */
  readonly receivedSpecimenCount: number;
  readonly departments: readonly OrderDepartmentRef[];
  /** Concise human summary, e.g. "Glucose, Creatinine +2". */
  readonly testSummary: string;
  /**
   * Precomputed lowercase haystack for deterministic search (order number,
   * patient name/ID, client, provider, test names/codes, accession numbers).
   * Contains no sensitive fields.
   */
  readonly searchText: string;
}

/** A collection-site option for the site filter. */
export interface CollectionSiteOption {
  readonly id: string;
  readonly name: string;
}

export interface OrderListMeta {
  readonly organizationName: string;
  readonly facilityName: string;
  readonly dataContextLabel: string;
}

/** The complete, unfiltered orders list model. */
export interface OrderListModel {
  readonly rows: readonly OrderListRow[];
  /** Canonical-ordered collection sites, for the site filter dropdown. */
  readonly collectionSites: readonly CollectionSiteOption[];
  readonly meta: OrderListMeta;
}

/* --------------------------------------------------------------- source ---- */
/** Injected source collections. Assembled by the demo adapter, never globally. */
export interface OrderListSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly orders: readonly Order[];
  readonly orderedTests: readonly OrderedTest[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly departments: readonly Department[];
  readonly specimens: readonly Specimen[];
  readonly demoPatients: readonly DemoPatient[];
  readonly clients: readonly Client[];
  readonly referringProviders: readonly ReferringProvider[];
  readonly collectionSites: readonly CollectionSite[];
}

/* -------------------------------------------------------------- filters ---- */
/** The four Version-1 filters. Empty string / "all" means no restriction. */
export interface OrderListFilters {
  readonly search: string;
  readonly status: OrderStatus | "all";
  readonly priority: OrderPriority | "all";
  readonly site: string | "all";
}

/** Summary counts for the list header. */
export interface OrderListSummary {
  readonly total: number;
  readonly filtered: number;
  readonly active: number;
  readonly completed: number;
  readonly urgentOrStat: number;
  readonly isFiltered: boolean;
}

/** Thrown when a required order relationship cannot be resolved. */
export class OrderListModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderListModelError";
  }
}
