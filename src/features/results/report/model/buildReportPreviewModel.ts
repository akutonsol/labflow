/**
 * Pure builder + lookup for the order-centered report preview. Deterministic,
 * read-only, no mutation, no wall clock, no clinical logic. It groups an order's
 * stored results by specimen and, when a stored `Report` exists for the order,
 * projects its stored metadata; otherwise it assembles a derived visual preview
 * and **fabricates no Report record** (no id/status/timestamp). Interpretation,
 * value, and status are copied from storage. An unknown order returns a
 * `{ kind: "not-found" }` lookup; a broken **required** relationship throws
 * `ReportPreviewModelError`. An order with no results yields a valid empty preview.
 */
import {
  RESULT_INTERPRETATION_METADATA,
  RESULT_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import { safeReferenceRangeDisplay } from "./referenceContext.js";
import {
  ReportPreviewModelError,
  SPECIMEN_TYPE_LABELS,
  CONTAINER_TYPE_LABELS,
  type ReportPreviewLookup,
  type ReportPreviewModel,
  type ReportPreviewSource,
  type ReportResultRow,
  type ReportSpecimenSection,
  type StoredReportMeta,
} from "./types.js";

/** Report status labels (a small local presentation map; not a workflow machine). */
const REPORT_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  generated: "Generated",
  released: "Released",
  amended: "Amended",
};

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

export function buildReportPreviewLookup(
  source: ReportPreviewSource,
  orderId: string,
): ReportPreviewLookup {
  const { organization, facility } = source;
  if (!organization)
    throw new ReportPreviewModelError("organization metadata is missing.");
  if (!facility)
    throw new ReportPreviewModelError("facility metadata is missing.");

  const order = source.orders.find((o) => o.id === orderId);
  if (!order) return { kind: "not-found", orderId };

  const req = <T>(value: T | undefined, what: string): T => {
    if (value === undefined)
      throw new ReportPreviewModelError(
        `${what} not found for order ${order.id}.`,
      );
    return value;
  };

  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const specimensById = indexById(source.specimens);
  const patientsById = indexById(source.demoPatients);
  const clientsById = indexById(source.clients);
  const providersById = indexById(source.referringProviders);
  const sitesById = indexById(source.collectionSites);
  const facilitiesById = indexById(source.facilities);
  const departmentsById = indexById(source.departments);
  const rangesById = indexById(source.referenceRanges);

  const patient = req(patientsById.get(order.patientId), "patient");
  const destinationFacility = req(
    facilitiesById.get(order.destinationFacilityId),
    "destination facility",
  );
  const client = order.clientId
    ? (clientsById.get(order.clientId) ?? null)
    : null;
  const provider = order.referringProviderId
    ? (providersById.get(order.referringProviderId) ?? null)
    : null;
  const site = order.collectionSiteId
    ? (sitesById.get(order.collectionSiteId) ?? null)
    : null;

  // Results that belong to this order (via ordered test → order).
  const orderResults = source.results.filter((r) => {
    const ot = orderedTestsById.get(r.orderedTestId);
    return ot ? ot.orderId === order.id : false;
  });

  // Group by stored specimen relationship (a missing specimen is a model error).
  const departmentNames = new Set<string>();
  const bySpecimen = new Map<string, ReportResultRow[]>();
  for (const r of orderResults) {
    const def = req(testDefsById.get(r.testDefinitionId), "test definition");
    const department = req(departmentsById.get(def.departmentId), "department");
    departmentNames.add(department.name);
    const range = r.referenceRangeId
      ? rangesById.get(r.referenceRangeId)
      : undefined;
    const row: ReportResultRow = {
      resultId: r.id,
      testCode: def.code,
      testName: def.name,
      value: r.value,
      valueKind: r.value.kind,
      valueUnit:
        r.value.kind === "numeric" ? (r.unit ?? r.value.unit ?? null) : null,
      interpretation: r.interpretation,
      interpretationLabel:
        RESULT_INTERPRETATION_METADATA[r.interpretation].label,
      status: r.status,
      statusLabel: RESULT_STATUS_METADATA[r.status].label,
      isReleased: r.status === "released",
      reportedAt: r.releasedAt ?? r.verifiedAt ?? r.enteredAt ?? null,
      referenceRangeDisplay: safeReferenceRangeDisplay(range),
    };
    // Every result must resolve to a stored specimen.
    req(specimensById.get(r.specimenId), "specimen");
    const list = bySpecimen.get(r.specimenId) ?? [];
    list.push(row);
    bySpecimen.set(r.specimenId, list);
  }

  const specimens: ReportSpecimenSection[] = [...bySpecimen.entries()]
    .map(([specimenId, rows]) => {
      const specimen = req(specimensById.get(specimenId), "specimen");
      const department = departmentsById.get(specimen.departmentId);
      return {
        specimenId: specimen.id,
        accessionNumber: specimen.accessionNumber,
        specimenTypeLabel:
          SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType,
        containerTypeLabel:
          CONTAINER_TYPE_LABELS[specimen.containerType] ??
          specimen.containerType,
        status: specimen.status,
        collectedAt: specimen.collectedAt ?? null,
        receivedAt: specimen.receivedAt ?? null,
        departmentName: department ? department.name : null,
        // Deterministic result order within a specimen: test code, then id.
        rows: [...rows].sort((a, b) =>
          a.testCode !== b.testCode
            ? a.testCode < b.testCode
              ? -1
              : 1
            : a.resultId < b.resultId
              ? -1
              : a.resultId > b.resultId
                ? 1
                : 0,
        ),
      };
    })
    // Deterministic specimen order by accession number.
    .sort((a, b) =>
      a.accessionNumber < b.accessionNumber
        ? -1
        : a.accessionNumber > b.accessionNumber
          ? 1
          : 0,
    );

  // Stored Report metadata (present only when a Report exists for this order).
  const storedReport = source.reports.find((rp) => rp.orderId === order.id);
  const report: StoredReportMeta | null = storedReport
    ? {
        reportId: storedReport.id,
        status: storedReport.status,
        statusLabel:
          REPORT_STATUS_LABELS[storedReport.status] ?? storedReport.status,
        generatedAt: storedReport.generatedAt ?? null,
        releasedAt: storedReport.releasedAt ?? null,
        version: storedReport.version,
      }
    : null;

  const source_ =
    report !== null
      ? "stored-report"
      : orderResults.length > 0
        ? "derived-preview"
        : "empty";

  const addressLines = destinationFacility.address
    ? [
        destinationFacility.address.line1,
        destinationFacility.address.line2,
        [
          destinationFacility.address.city,
          destinationFacility.address.region,
          destinationFacility.address.postalCode,
        ]
          .filter(Boolean)
          .join(", "),
      ].filter((l): l is string => Boolean(l))
    : [];

  const model: ReportPreviewModel = {
    source: source_,
    order: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      priority: order.priority,
      status: order.status,
      orderedAt: order.orderedAt ?? null,
      collectedAt: order.collectedAt ?? null,
      receivedAt: order.receivedAt ?? null,
      demoPatientId: patient.id,
      patientDisplayName: patient.displayName,
      clientName: client ? client.organizationName : null,
      providerName: provider ? provider.displayName : null,
      providerCredentials: provider ? (provider.credentials ?? null) : null,
      collectionSiteName: site ? site.name : null,
    },
    facility: {
      organizationName: organization.name,
      facilityName: destinationFacility.name,
      facilityCode: destinationFacility.code,
      addressLines,
    },
    departments: [...departmentNames].sort((a, b) =>
      a < b ? -1 : a > b ? 1 : 0,
    ),
    specimens,
    report,
    resultCount: orderResults.length,
    hasUnreleasedResults: orderResults.some((r) => r.status !== "released"),
    meta: {
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };

  return { kind: "found", model };
}
