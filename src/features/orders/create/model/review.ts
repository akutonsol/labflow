/**
 * Pure review projection — turns the current form values into a read-only
 * summary resolved against the options. Deterministic; no mutation, no clinical
 * logic. Tests are grouped by department (alphabetical), tests by name.
 */
import type {
  CreateOrderFormValues,
  CreateOrderOptions,
  OrderReview,
  ReviewTestGroup,
} from "./types.js";

export function buildOrderReview(
  values: CreateOrderFormValues,
  options: CreateOrderOptions,
): OrderReview {
  const patient =
    options.patients.find((p) => p.id === values.patientId) ?? null;
  const client = options.clients.find((c) => c.id === values.clientId) ?? null;
  const provider =
    options.providers.find((p) => p.id === values.referringProviderId) ?? null;
  const site =
    options.collectionSites.find((s) => s.id === values.collectionSiteId) ??
    null;
  const priority =
    options.priorities.find((p) => p.value === values.priority) ?? null;

  const testsById = new Map(options.testDefinitions.map((t) => [t.id, t]));
  const groups = new Map<string, { code: string; name: string }[]>();
  for (const id of values.testDefinitionIds) {
    const t = testsById.get(id);
    if (!t) continue; // unknown ids are dropped from the summary (schema blocks them)
    const list = groups.get(t.departmentName);
    if (list) list.push({ code: t.code, name: t.name });
    else groups.set(t.departmentName, [{ code: t.code, name: t.name }]);
  }

  const testsByDepartment: ReviewTestGroup[] = [...groups.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([departmentName, tests]) => ({
      departmentName,
      tests: [...tests].sort((a, b) => (a.name < b.name ? -1 : 1)),
    }));

  return {
    patient,
    client,
    provider,
    site,
    facility: options.destinationFacility,
    priority,
    requestedCollectionDate: values.requestedCollectionDate,
    requestedCollectionTime: values.requestedCollectionTime,
    testsByDepartment,
    testCount: values.testDefinitionIds.length,
    clinicalNote: values.clinicalNote,
    collectionInstructions: values.collectionInstructions,
  };
}
