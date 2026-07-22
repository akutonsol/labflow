/**
 * Pure builder for the Test Catalog view model. Deterministic, read-only, stable
 * ordering, no mutation. A broken required relationship (missing department, an
 * orphaned range, or an unknown panel member) raises a controlled
 * `CatalogModelError`. No React/CSS/icons, no wall clock, no clinical
 * calculation, no interpretation or recommendation — only resolution + sorting.
 */
import {
  CatalogModelError,
  RESULT_KIND_LABELS,
  SPECIMEN_TYPE_LABELS,
  type CatalogModel,
  type CatalogSource,
  type CatalogTestRow,
  type CatalogPanelRow,
  type CatalogReferenceRange,
  type CatalogPanelRef,
  type CatalogPanelMember,
} from "./types.js";

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function num(v: number | undefined): number | null {
  return v === undefined ? null : v;
}

/** Rank for reference-range applicability ordering: any → female → male. */
const SEX_RANK: Record<string, number> = { any: 0, female: 1, male: 2 };

export function buildCatalogModel(source: CatalogSource): CatalogModel {
  const { organization, facility } = source;
  if (!organization)
    throw new CatalogModelError("organization metadata is missing.");
  if (!facility) throw new CatalogModelError("facility metadata is missing.");

  const departmentsById = new Map(source.departments.map((d) => [d.id, d]));
  const dept = (id: string) => {
    const d = departmentsById.get(id);
    if (!d) throw new CatalogModelError(`department ${id} not found.`);
    return d;
  };

  const testsById = new Map(source.testDefinitions.map((t) => [t.id, t]));

  // Reference ranges grouped by test, each verified to resolve to a real test.
  const rangesByTest = new Map<string, CatalogReferenceRange[]>();
  for (const r of source.referenceRanges) {
    if (!testsById.has(r.testDefinitionId))
      throw new CatalogModelError(
        `reference range ${r.id} references unknown test ${r.testDefinitionId}.`,
      );
    const summary: CatalogReferenceRange = {
      id: r.id,
      applicabilitySex: r.applicabilitySex,
      ageMinYears: num(r.ageMinYears),
      ageMaxYears: num(r.ageMaxYears),
      lowerBound: num(r.lowerBound),
      upperBound: num(r.upperBound),
      unit: r.unit ?? null,
      displayText: r.displayText,
      criticalLowerBound: num(r.criticalLowerBound),
      criticalUpperBound: num(r.criticalUpperBound),
      active: r.active,
    };
    const list = rangesByTest.get(r.testDefinitionId);
    if (list) list.push(summary);
    else rangesByTest.set(r.testDefinitionId, [summary]);
  }
  // Ranges sorted by applicability (any → female → male) then display text.
  for (const list of rangesByTest.values())
    list.sort(
      (a, b) =>
        (SEX_RANK[a.applicabilitySex] ?? 9) -
          (SEX_RANK[b.applicabilitySex] ?? 9) ||
        byText(a.displayText, b.displayText),
    );

  // Panel memberships per test (reverse lookup), each member validated.
  const membershipsByTest = new Map<string, CatalogPanelRef[]>();
  for (const p of source.testPanels) {
    for (const memberId of p.testDefinitionIds) {
      if (!testsById.has(memberId))
        throw new CatalogModelError(
          `panel ${p.id} references unknown test ${memberId}.`,
        );
      const ref: CatalogPanelRef = { id: p.id, code: p.code, name: p.name };
      const list = membershipsByTest.get(memberId);
      if (list) list.push(ref);
      else membershipsByTest.set(memberId, [ref]);
    }
  }
  for (const list of membershipsByTest.values())
    list.sort((a, b) => byText(a.name, b.name) || byText(a.code, b.code));

  const tests: CatalogTestRow[] = source.testDefinitions.map((t) => {
    const d = dept(t.departmentId);
    const specimenLabels = t.specimenTypes.map(
      (s) => SPECIMEN_TYPE_LABELS[s] ?? s,
    );
    const ranges = rangesByTest.get(t.id) ?? [];
    const memberships = membershipsByTest.get(t.id) ?? [];
    const searchText = [
      t.name,
      t.shortName,
      t.code,
      d.name,
      d.code,
      ...specimenLabels,
      ...t.specimenTypes,
      ...memberships.map((m) => m.name),
      ...memberships.map((m) => m.code),
    ]
      .join(" ")
      .toLowerCase();
    return {
      testDefinitionId: t.id,
      code: t.code,
      name: t.name,
      shortName: t.shortName,
      departmentId: d.id,
      departmentCode: d.code,
      departmentName: d.name,
      specimenTypes: specimenLabels,
      specimenSummary: specimenLabels.join(", "),
      resultKind: t.resultKind,
      resultKindLabel: RESULT_KIND_LABELS[t.resultKind],
      defaultUnit: t.defaultUnit ?? null,
      turnaroundTargetMinutes: t.turnaroundTargetMinutes,
      active: t.active,
      referenceRanges: ranges,
      panelMemberships: memberships,
      searchText,
    };
  });
  // Tests sorted department → name → code.
  tests.sort(
    (a, b) =>
      byText(a.departmentName, b.departmentName) ||
      byText(a.name, b.name) ||
      byText(a.code, b.code),
  );

  const panels: CatalogPanelRow[] = source.testPanels.map((p) => {
    const members: CatalogPanelMember[] = p.testDefinitionIds.map((id) => {
      const t = testsById.get(id)!; // validated above
      return {
        id: t.id,
        code: t.code,
        name: t.name,
        departmentName: dept(t.departmentId).name,
      };
    });
    const deptNames = [...new Set(members.map((m) => m.departmentName))];
    const departmentSummary = p.departmentId
      ? dept(p.departmentId).name
      : deptNames.length === 1
        ? deptNames[0]!
        : "Multiple departments";
    const searchText = [
      p.name,
      p.code,
      departmentSummary,
      ...members.map((m) => m.name),
      ...members.map((m) => m.code),
    ]
      .join(" ")
      .toLowerCase();
    return {
      panelId: p.id,
      code: p.code,
      name: p.name,
      members,
      memberCount: members.length,
      departmentSummary,
      active: p.active,
      searchText,
    };
  });
  // Panels sorted name → code.
  panels.sort((a, b) => byText(a.name, b.name) || byText(a.code, b.code));

  const departments = [...source.departments]
    .sort((a, b) => byText(a.name, b.name))
    .map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      discipline: d.discipline,
    }));

  return {
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration catalog",
      timezone: "America/Chicago",
      totalTests: tests.length,
      totalPanels: panels.length,
      totalReferenceRanges: source.referenceRanges.length,
      departmentCount: departments.length,
    },
    departments,
    tests,
    panels,
  };
}
