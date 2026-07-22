/**
 * Pure builder for the Create Order option model. Deterministic, read-only,
 * stable ordering, no mutation, no clinical logic, no wall clock. A broken
 * required relationship raises a controlled `CreateOrderOptionsError`.
 */
import {
  ORDER_PRIORITY_VALUES,
  ORDER_PRIORITY_METADATA,
} from "../../../../domain/definitions.js";
import {
  CreateOrderOptionsError,
  type CreateOrderOptions,
  type CreateOrderSource,
  type PriorityOption,
  type TestOption,
  type PanelOption,
} from "./types.js";

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function indexById<T extends { readonly id: string }>(items: readonly T[]) {
  return new Map(items.map((i) => [i.id, i] as const));
}

export function buildCreateOrderOptions(
  source: CreateOrderSource,
): CreateOrderOptions {
  const { organization, facility } = source;
  if (!organization)
    throw new CreateOrderOptionsError("organization metadata is missing.");
  if (!facility)
    throw new CreateOrderOptionsError("facility metadata is missing.");

  const departmentsById = indexById(source.departments);
  const dept = (id: string) => {
    const d = departmentsById.get(id);
    if (!d) throw new CreateOrderOptionsError(`department ${id} not found.`);
    return d;
  };

  const patients = [...source.demoPatients]
    .sort((a, b) => byText(a.displayName, b.displayName))
    .map((p) => ({
      id: p.id,
      displayName: p.displayName,
      dateOfBirth: p.dateOfBirth,
      administrativeSex: p.administrativeSex,
    }));

  const providers = [...source.referringProviders]
    .sort((a, b) => byText(a.displayName, b.displayName))
    .map((p) => ({
      id: p.id,
      clientId: p.clientId,
      displayName: p.displayName,
      credentials: p.credentials ?? null,
      specialty: p.specialty ?? null,
    }));

  const clientIdsWithProvider = new Set(providers.map((p) => p.clientId));
  const clients = [...source.clients]
    .filter((c) => clientIdsWithProvider.has(c.id)) // never offer a dead-end client
    .sort((a, b) => byText(a.organizationName, b.organizationName))
    .map((c) => ({
      id: c.id,
      name: c.organizationName,
      code: c.code,
      type: c.type,
    }));

  const collectionSites = [...source.collectionSites]
    .sort((a, b) => byText(a.name, b.name))
    .map((s) => ({ id: s.id, name: s.name, code: s.code }));

  const departments = [...source.departments]
    .sort((a, b) => byText(a.name, b.name))
    .map((d) => ({ id: d.id, code: d.code, name: d.name }));

  const testDefinitions: TestOption[] = [...source.testDefinitions]
    .sort((a, b) => byText(a.name, b.name))
    .map((t) => ({
      id: t.id,
      code: t.code,
      name: t.name,
      shortName: t.shortName,
      departmentId: t.departmentId,
      departmentName: dept(t.departmentId).name,
      resultKind: t.resultKind,
      specimenTypes: t.specimenTypes,
      defaultUnit: t.defaultUnit ?? null,
      turnaroundTargetMinutes: t.turnaroundTargetMinutes,
    }));

  const panels: PanelOption[] = [...source.testPanels]
    .sort((a, b) => byText(a.name, b.name))
    .map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      testDefinitionIds: p.testDefinitionIds,
      departmentName: p.departmentId ? dept(p.departmentId).name : null,
    }));

  const priorities: PriorityOption[] = ORDER_PRIORITY_VALUES.map((value) => ({
    value,
    label: ORDER_PRIORITY_METADATA[value].label,
    description: ORDER_PRIORITY_METADATA[value].description,
  }));

  return {
    patients,
    clients,
    providers,
    collectionSites,
    destinationFacility: {
      id: facility.id,
      name: facility.name,
      code: facility.code,
    },
    departments,
    testDefinitions,
    panels,
    priorities,
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}
