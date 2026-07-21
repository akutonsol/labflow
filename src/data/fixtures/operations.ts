/**
 * Operational graph — orders, ordered tests, specimens, aliquots, work items,
 * results, and reports. These entities are tightly coupled (reciprocal IDs), so
 * they are constructed together in one deterministic pass from a fixed list of
 * order archetypes. No randomness, no runtime clock: every value is derived from
 * the archetype table and the pure `_time` helpers.
 *
 * Result interpretations are **authored** per archetype (stored, never derived
 * from the value). Critical interpretations are intentionally rare.
 */
import type {
  Order,
  OrderedTest,
  Specimen,
  Aliquot,
  WorkItem,
  Result,
  Report,
  ResultValue,
  OrderStatus,
  SpecimenStatus,
  WorkItemStatus,
  ResultStatus,
  SpecimenIntegrity,
  ResultInterpretation,
  OperationalException,
  OrderPriority,
} from "../../domain/index.js";
import { TEST_DEFINITIONS, REFERENCE_RANGES } from "./catalog.js";
import { at } from "./_time.js";

/* ------------------------------------------------------------ lookup tables */

const TEST_BY_CODE = new Map<string, (typeof TEST_DEFINITIONS)[number]>(
  TEST_DEFINITIONS.map((t) => [t.code, t]),
);
const RANGE_BY_TEST = new Map<string, string>();
for (const r of REFERENCE_RANGES) {
  if (!RANGE_BY_TEST.has(r.testDefinitionId))
    RANGE_BY_TEST.set(r.testDefinitionId, r.id);
}

const PROVIDER_BY_CLIENT: Record<string, string> = {
  "CLT-DEMO-001": "PRV-DEMO-001",
  "CLT-DEMO-002": "PRV-DEMO-002",
  "CLT-DEMO-003": "PRV-DEMO-004",
  "CLT-DEMO-004": "PRV-DEMO-005",
  "CLT-DEMO-005": "PRV-DEMO-007",
  "CLT-DEMO-006": "PRV-DEMO-009",
};

const SITES = [
  "SITE-DEMO-RIVERSIDE",
  "SITE-DEMO-LAKESIDE",
  "SITE-DEMO-WESTFIELD",
];

const DEPT_SPECIMEN: Record<
  string,
  { type: Specimen["specimenType"]; container: Specimen["containerType"] }
> = {
  "DEP-DEMO-HEM": { type: "whole-blood", container: "edta-tube" },
  "DEP-DEMO-CHE": { type: "serum", container: "sst" },
  "DEP-DEMO-MIC": { type: "urine", container: "sterile-container" },
  "DEP-DEMO-MOL": { type: "swab", container: "swab-transport" },
  "DEP-DEMO-IMM": { type: "serum", container: "sst" },
  "DEP-DEMO-HIS": { type: "tissue", container: "sterile-container" },
};

const DEPT_STAFF: Record<string, { mls: string; supervisor: string }> = {
  "DEP-DEMO-HEM": { mls: "USR-DEMO-005", supervisor: "USR-DEMO-002" },
  "DEP-DEMO-CHE": { mls: "USR-DEMO-006", supervisor: "USR-DEMO-003" },
  "DEP-DEMO-MIC": { mls: "USR-DEMO-007", supervisor: "USR-DEMO-001" },
  "DEP-DEMO-MOL": { mls: "USR-DEMO-007", supervisor: "USR-DEMO-001" },
  "DEP-DEMO-IMM": { mls: "USR-DEMO-006", supervisor: "USR-DEMO-003" },
  "DEP-DEMO-HIS": { mls: "USR-DEMO-005", supervisor: "USR-DEMO-004" },
};

const DEPT_EQUIPMENT: Record<string, string> = {
  "DEP-DEMO-HEM": "EQP-DEMO-HEM1",
  "DEP-DEMO-CHE": "EQP-DEMO-CHE1",
  "DEP-DEMO-MIC": "EQP-DEMO-MIC1",
  "DEP-DEMO-MOL": "EQP-DEMO-MOL1",
  "DEP-DEMO-IMM": "EQP-DEMO-IMM1",
  "DEP-DEMO-HIS": "EQP-DEMO-HIS1",
};

/** Authored numeric values keyed by test code, per interpretation bucket. */
const NUM: Record<
  string,
  {
    unit: string;
    normal: number;
    low: number;
    high: number;
    critLow?: number;
    critHigh?: number;
  }
> = {
  HGB: {
    unit: "g/dL",
    normal: 14.0,
    low: 10.5,
    high: 18.5,
    critLow: 6.4,
    critHigh: 20.5,
  },
  WBC: { unit: "10^9/L", normal: 7.0, low: 2.6, high: 15.2 },
  PLT: { unit: "10^9/L", normal: 250, low: 92, high: 520 },
  HCT: { unit: "%", normal: 42, low: 30, high: 52 },
  GLU: {
    unit: "mg/dL",
    normal: 88,
    low: 62,
    high: 178,
    critLow: 38,
    critHigh: 520,
  },
  CREA: { unit: "mg/dL", normal: 0.9, low: 0.5, high: 2.2 },
  K: {
    unit: "mmol/L",
    normal: 4.2,
    low: 3.1,
    high: 5.6,
    critLow: 2.4,
    critHigh: 6.7,
  },
  NA: {
    unit: "mmol/L",
    normal: 140,
    low: 131,
    high: 149,
    critLow: 117,
    critHigh: 162,
  },
  ALT: { unit: "U/L", normal: 28, low: 6, high: 96 },
  TSH: { unit: "mIU/L", normal: 2.1, low: 0.2, high: 6.6 },
  CRP: { unit: "mg/L", normal: 2.0, low: 0.5, high: 46 },
};

const QUAL_NEGATIVE: Record<string, string> = {
  UCX: "No growth",
  BCX: "No growth",
  FLU: "Not detected",
  COV: "Not detected",
  ANA: "Negative",
};

/* --------------------------------------------------------------- archetypes */

type Stage =
  | "draft"
  | "collected"
  | "received"
  | "accessioned"
  | "processing"
  | "review"
  | "verified"
  | "released"
  | "amended"
  | "cancelled"
  | "rejected"
  | "blocked";

interface Archetype {
  patient: number;
  client: number;
  site: number;
  priority: OrderPriority;
  dayAgo: number;
  hour: number;
  stage: Stage;
  tests: string[];
  integrity?: SpecimenIntegrity;
  interp?: Record<string, ResultInterpretation>;
  exception?: OperationalException;
  cancelReason?: string;
  rejectReason?: string;
}

const A: readonly Archetype[] = [
  {
    patient: 0,
    client: 0,
    site: 0,
    priority: "routine",
    dayAgo: 0,
    hour: 8,
    stage: "draft",
    tests: ["HGB", "WBC"],
  },
  {
    patient: 1,
    client: 1,
    site: 1,
    priority: "routine",
    dayAgo: 0,
    hour: 8,
    stage: "collected",
    tests: ["GLU", "CREA"],
  },
  {
    patient: 2,
    client: 2,
    site: 0,
    priority: "urgent",
    dayAgo: 0,
    hour: 8,
    stage: "received",
    tests: ["HGB", "WBC"],
    integrity: "temperature-excursion",
  },
  {
    patient: 3,
    client: 3,
    site: 1,
    priority: "routine",
    dayAgo: 0,
    hour: 7,
    stage: "accessioned",
    tests: ["TSH", "GLU"],
  },
  {
    patient: 4,
    client: 4,
    site: 2,
    priority: "routine",
    dayAgo: 0,
    hour: 7,
    stage: "processing",
    tests: ["GLU", "CREA", "K", "HGB"],
    integrity: "hemolyzed",
  },
  {
    patient: 5,
    client: 5,
    site: 0,
    priority: "stat",
    dayAgo: 0,
    hour: 6,
    stage: "review",
    tests: ["HGB", "WBC", "PLT"],
    exception: "manual-review-required",
    integrity: "clotted",
  },
  {
    patient: 6,
    client: 0,
    site: 1,
    priority: "routine",
    dayAgo: 0,
    hour: 6,
    stage: "review",
    tests: ["UCX"],
  },
  {
    patient: 7,
    client: 1,
    site: 0,
    priority: "urgent",
    dayAgo: 0,
    hour: 5,
    stage: "verified",
    tests: ["GLU", "K"],
    interp: { K: "critical-high" },
  },
  {
    patient: 8,
    client: 2,
    site: 2,
    priority: "routine",
    dayAgo: 0,
    hour: 4,
    stage: "released",
    tests: ["HGB", "WBC", "PLT", "HCT", "GLU", "K"],
  },
  {
    patient: 9,
    client: 3,
    site: 0,
    priority: "routine",
    dayAgo: 1,
    hour: 8,
    stage: "released",
    tests: ["GLU", "CREA", "K", "NA", "HGB"],
  },
  {
    patient: 10,
    client: 4,
    site: 1,
    priority: "stat",
    dayAgo: 0,
    hour: 5,
    stage: "blocked",
    tests: ["K", "NA"],
    exception: "instrument-hold",
  },
  {
    patient: 11,
    client: 5,
    site: 0,
    priority: "routine",
    dayAgo: 0,
    hour: 6,
    stage: "blocked",
    tests: ["FLU", "COV"],
    exception: "qc-hold",
  },
  {
    patient: 12,
    client: 0,
    site: 2,
    priority: "routine",
    dayAgo: 0,
    hour: 7,
    stage: "processing",
    tests: ["FLU", "COV"],
  },
  {
    patient: 13,
    client: 1,
    site: 0,
    priority: "urgent",
    dayAgo: 2,
    hour: 8,
    stage: "released",
    tests: ["TSH", "CRP", "HGB"],
  },
  {
    patient: 14,
    client: 2,
    site: 1,
    priority: "routine",
    dayAgo: 3,
    hour: 9,
    stage: "released",
    tests: ["HGB", "WBC", "PLT", "HCT"],
    interp: { HGB: "abnormal-low" },
  },
  {
    patient: 15,
    client: 3,
    site: 0,
    priority: "routine",
    dayAgo: 4,
    hour: 8,
    stage: "released",
    tests: ["GLU", "CREA", "K", "NA", "HGB", "WBC"],
    interp: { GLU: "abnormal-high" },
  },
  {
    patient: 16,
    client: 4,
    site: 2,
    priority: "routine",
    dayAgo: 5,
    hour: 8,
    stage: "released",
    tests: ["SPT"],
  },
  {
    patient: 17,
    client: 5,
    site: 1,
    priority: "routine",
    dayAgo: 6,
    hour: 9,
    stage: "amended",
    tests: ["GLU", "K"],
    interp: { K: "abnormal-high" },
  },
  {
    patient: 18,
    client: 0,
    site: 0,
    priority: "routine",
    dayAgo: 7,
    hour: 8,
    stage: "released",
    tests: ["UCX"],
    interp: { UCX: "indeterminate" },
  },
  {
    patient: 19,
    client: 1,
    site: 2,
    priority: "urgent",
    dayAgo: 0,
    hour: 8,
    stage: "rejected",
    tests: ["HGB", "WBC"],
    integrity: "insufficient",
    exception: "recollection-requested",
    rejectReason: "Quantity not sufficient for testing.",
  },
  {
    patient: 20,
    client: 2,
    site: 0,
    priority: "routine",
    dayAgo: 0,
    hour: 8,
    stage: "rejected",
    tests: ["GLU", "CREA"],
    integrity: "mislabeled",
    exception: "recollection-requested",
    rejectReason: "Label discrepancy identified on receipt.",
  },
  {
    patient: 21,
    client: 3,
    site: 1,
    priority: "routine",
    dayAgo: 0,
    hour: 8,
    stage: "rejected",
    tests: ["K", "NA"],
    integrity: "leaking",
    exception: "recollection-requested",
    rejectReason: "Container leaking on arrival.",
  },
  {
    patient: 0,
    client: 4,
    site: 0,
    priority: "routine",
    dayAgo: 0,
    hour: 9,
    stage: "cancelled",
    tests: ["TSH", "CRP"],
    cancelReason: "Duplicate order withdrawn.",
  },
  {
    patient: 1,
    client: 5,
    site: 1,
    priority: "routine",
    dayAgo: 8,
    hour: 8,
    stage: "released",
    tests: ["HGB", "WBC", "GLU", "CREA"],
  },
  {
    patient: 2,
    client: 0,
    site: 0,
    priority: "stat",
    dayAgo: 0,
    hour: 7,
    stage: "processing",
    tests: ["GLU", "K", "NA"],
    exception: "delayed",
  },
  {
    patient: 3,
    client: 1,
    site: 2,
    priority: "routine",
    dayAgo: 10,
    hour: 8,
    stage: "released",
    tests: ["GLU", "CREA", "K", "NA", "HGB", "WBC"],
    interp: { NA: "critical-low" },
  },
  {
    patient: 4,
    client: 2,
    site: 0,
    priority: "routine",
    dayAgo: 12,
    hour: 9,
    stage: "released",
    tests: ["TSH", "CRP", "GLU", "K"],
  },
  {
    patient: 5,
    client: 3,
    site: 1,
    priority: "routine",
    dayAgo: 14,
    hour: 8,
    stage: "released",
    tests: ["HGB", "WBC", "UCX"],
  },
] as const;

/* ------------------------------------------------------------- stage config */

interface StageConfig {
  order: OrderStatus;
  specimen: SpecimenStatus;
  work: WorkItemStatus | null;
  result: ResultStatus | null;
  report: "released" | "amended" | null;
  aliquot: boolean;
  m: {
    collected?: boolean;
    received?: boolean;
    accessioned?: boolean;
    specCompleted?: boolean;
    queued?: boolean;
    started?: boolean;
    workCompleted?: boolean;
    entered?: boolean;
    reviewed?: boolean;
    verified?: boolean;
    released?: boolean;
    amended?: boolean;
  };
}

const STAGES: Record<Stage, StageConfig> = {
  draft: {
    order: "draft",
    specimen: "expected",
    work: null,
    result: null,
    report: null,
    aliquot: false,
    m: {},
  },
  collected: {
    order: "received",
    specimen: "collected",
    work: "queued",
    result: null,
    report: null,
    aliquot: false,
    m: { collected: true, queued: true },
  },
  received: {
    order: "received",
    specimen: "received",
    work: "queued",
    result: null,
    report: null,
    aliquot: false,
    m: { collected: true, received: true, queued: true },
  },
  accessioned: {
    order: "in-progress",
    specimen: "accessioned",
    work: "assigned",
    result: "pending",
    report: null,
    aliquot: false,
    m: { collected: true, received: true, accessioned: true, queued: true },
  },
  processing: {
    order: "in-progress",
    specimen: "in-processing",
    work: "in-progress",
    result: "preliminary",
    report: null,
    aliquot: true,
    m: {
      collected: true,
      received: true,
      accessioned: true,
      queued: true,
      started: true,
      entered: true,
    },
  },
  review: {
    order: "in-progress",
    specimen: "in-processing",
    work: "awaiting-review",
    result: "awaiting-review",
    report: null,
    aliquot: true,
    m: {
      collected: true,
      received: true,
      accessioned: true,
      queued: true,
      started: true,
      entered: true,
    },
  },
  verified: {
    order: "in-progress",
    specimen: "completed",
    work: "completed",
    result: "verified",
    report: null,
    aliquot: false,
    m: {
      collected: true,
      received: true,
      accessioned: true,
      specCompleted: true,
      queued: true,
      started: true,
      workCompleted: true,
      entered: true,
      reviewed: true,
      verified: true,
    },
  },
  released: {
    order: "completed",
    specimen: "completed",
    work: "completed",
    result: "released",
    report: "released",
    aliquot: false,
    m: {
      collected: true,
      received: true,
      accessioned: true,
      specCompleted: true,
      queued: true,
      started: true,
      workCompleted: true,
      entered: true,
      reviewed: true,
      verified: true,
      released: true,
    },
  },
  amended: {
    order: "completed",
    specimen: "completed",
    work: "completed",
    result: "amended",
    report: "amended",
    aliquot: false,
    m: {
      collected: true,
      received: true,
      accessioned: true,
      specCompleted: true,
      queued: true,
      started: true,
      workCompleted: true,
      entered: true,
      reviewed: true,
      verified: true,
      released: true,
      amended: true,
    },
  },
  cancelled: {
    order: "cancelled",
    specimen: "expected",
    work: null,
    result: null,
    report: null,
    aliquot: false,
    m: {},
  },
  rejected: {
    order: "in-progress",
    specimen: "rejected",
    work: "blocked",
    result: null,
    report: null,
    aliquot: false,
    m: { collected: true, received: true, queued: true },
  },
  blocked: {
    order: "in-progress",
    specimen: "accessioned",
    work: "blocked",
    result: null,
    report: null,
    aliquot: false,
    m: {
      collected: true,
      received: true,
      accessioned: true,
      queued: true,
      started: true,
    },
  },
};

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0");
}

function resultValue(code: string, interp: ResultInterpretation): ResultValue {
  const def = TEST_BY_CODE.get(code)!;
  if (def.resultKind === "numeric") {
    const n = NUM[code]!;
    const value =
      interp === "abnormal-low"
        ? n.low
        : interp === "abnormal-high"
          ? n.high
          : interp === "critical-low"
            ? (n.critLow ?? n.low)
            : interp === "critical-high"
              ? (n.critHigh ?? n.high)
              : n.normal;
    return { kind: "numeric", value, unit: n.unit };
  }
  if (def.resultKind === "qualitative") {
    const value =
      interp === "indeterminate"
        ? "Indeterminate"
        : interp === "abnormal-high" || interp === "abnormal-low"
          ? "Detected"
          : (QUAL_NEGATIVE[code] ?? "Negative");
    return { kind: "qualitative", value };
  }
  return {
    kind: "textual",
    value:
      "Specimen reviewed. No malignancy identified. Benign findings. (Fictional demonstration report.)",
  };
}

function defaultInterp(code: string): ResultInterpretation {
  const def = TEST_BY_CODE.get(code)!;
  if (def.resultKind === "textual") return "not-applicable";
  return "normal";
}

/* ------------------------------------------------------------------ builder */

const orders: Order[] = [];
const orderedTests: OrderedTest[] = [];
const specimens: Specimen[] = [];
const aliquots: Aliquot[] = [];
const workItems: WorkItem[] = [];
const results: Result[] = [];
const reports: Report[] = [];

let ordSeq = 0;
let otsSeq = 0;
let spcSeq = 0;
let alqSeq = 0;
let wrkSeq = 0;
let resSeq = 0;
let rptSeq = 0;
let accSeq = 4000;

A.forEach((arc) => {
  const cfg = STAGES[arc.stage];
  const dayAgo = arc.dayAgo;
  const hour = arc.hour;
  const t = (minute: number) => at(dayAgo, hour, minute);

  const orderId = `ORD-DEMO-${pad(++ordSeq, 5)}`;
  const patientId = `PT-DEMO-${pad(arc.patient + 1, 4)}`;
  const clientId = `CLT-DEMO-${pad(arc.client + 1, 3)}`;
  const providerId = PROVIDER_BY_CLIENT[clientId]!;
  const siteId = SITES[arc.site]!;

  // Group ordered tests by department → one specimen per department.
  const byDept = new Map<string, string[]>();
  for (const code of arc.tests) {
    const dept = TEST_BY_CODE.get(code)!.departmentId;
    const existing = byDept.get(dept);
    if (existing) existing.push(code);
    else byDept.set(dept, [code]);
  }

  const orderTestIds: string[] = [];
  const orderSpecimenIds: string[] = [];

  for (const [dept, codes] of byDept) {
    const specimenId = `SPC-DEMO-${pad(++spcSeq, 6)}`;
    const specTestIds: string[] = [];
    const aliquotIds: string[] = [];

    // Ordered tests + work items + results for this specimen's department.
    for (const code of codes) {
      const def = TEST_BY_CODE.get(code)!;
      const otsId = `OTS-DEMO-${pad(++otsSeq, 5)}`;
      specTestIds.push(otsId);
      orderTestIds.push(otsId);

      let workItemId: string | undefined;
      let resultId: string | undefined;

      if (cfg.work) {
        workItemId = `WRK-DEMO-${pad(++wrkSeq, 6)}`;
        const wantsResult = cfg.result !== null && arc.stage !== "blocked";
        if (wantsResult) resultId = `RES-DEMO-${pad(++resSeq, 6)}`;

        workItems.push({
          id: workItemId,
          orderedTestId: otsId,
          specimenId,
          departmentId: dept,
          equipmentId:
            cfg.m.started || cfg.work === "completed" || cfg.work === "blocked"
              ? DEPT_EQUIPMENT[dept]
              : undefined,
          assignedUserId:
            cfg.work === "queued" ? undefined : DEPT_STAFF[dept]!.mls,
          priority: arc.priority,
          status: cfg.work,
          queuedAt: t(65),
          startedAt: cfg.m.started ? t(95) : undefined,
          targetCompletionAt: at(
            dayAgo,
            hour,
            65 + def.turnaroundTargetMinutes,
          ),
          completedAt: cfg.m.workCompleted ? t(160) : undefined,
          operationalException: arc.exception,
          holdReason:
            cfg.work === "blocked" ? "Held pending resolution." : undefined,
        });

        if (resultId) {
          const interp = arc.interp?.[code] ?? defaultInterp(code);
          results.push({
            id: resultId,
            orderedTestId: otsId,
            workItemId,
            testDefinitionId: def.id,
            specimenId,
            value: resultValue(code, interp),
            unit: def.resultKind === "numeric" ? def.defaultUnit : undefined,
            referenceRangeId: RANGE_BY_TEST.get(def.id),
            interpretation: interp,
            status: cfg.result!,
            enteredAt: cfg.m.entered ? t(165) : undefined,
            enteredById: cfg.m.entered ? DEPT_STAFF[dept]!.mls : undefined,
            reviewedAt: cfg.m.reviewed ? t(185) : undefined,
            reviewedById: cfg.m.reviewed
              ? DEPT_STAFF[dept]!.supervisor
              : undefined,
            verifiedAt: cfg.m.verified ? t(200) : undefined,
            verifiedById: cfg.m.verified
              ? DEPT_STAFF[dept]!.supervisor
              : undefined,
            releasedAt: cfg.m.released ? t(220) : undefined,
            amendedAt: cfg.m.amended ? t(250) : undefined,
          });
        }
      }

      orderedTests.push({
        id: otsId,
        orderId,
        testDefinitionId: def.id,
        specimenId,
        workItemId,
        resultId,
        status: cfg.work ?? "queued",
        priority: arc.priority,
        orderedAt: t(0),
        targetCompletionAt: at(dayAgo, hour, def.turnaroundTargetMinutes),
      });
    }

    if (cfg.aliquot) {
      const aliquotId = `ALQ-DEMO-${pad(++alqSeq, 4)}`;
      aliquotIds.push(aliquotId);
      aliquots.push({
        id: aliquotId,
        parentSpecimenId: specimenId,
        label: "A1",
        departmentId: dept,
        status: "in-processing",
        createdAt: t(70),
        storageLocation: `${TEST_BY_CODE.get(codes[0]!)!.code}-RACK`,
        orderedTestIds: specTestIds,
      });
    }

    const spec: Specimen = {
      id: specimenId,
      accessionNumber: `ACC-DEMO-${pad(++accSeq, 6)}`,
      orderId,
      patientId,
      specimenType: DEPT_SPECIMEN[dept]!.type,
      containerType: DEPT_SPECIMEN[dept]!.container,
      status: cfg.specimen,
      integrity: arc.integrity ?? "acceptable",
      collectionSiteId: siteId,
      destinationFacilityId: "FAC-DEMO-001",
      departmentId: dept,
      collectedAt: cfg.m.collected ? t(25) : undefined,
      receivedAt: cfg.m.received ? t(45) : undefined,
      accessionedAt: cfg.m.accessioned ? t(60) : undefined,
      completedAt: cfg.m.specCompleted ? t(205) : undefined,
      rejectionReason:
        cfg.specimen === "rejected" ? arc.rejectReason : undefined,
      aliquotIds,
      orderedTestIds: specTestIds,
    };
    specimens.push(spec);
    orderSpecimenIds.push(specimenId);
  }

  orders.push({
    id: orderId,
    orderNumber: `NSD-${pad(ordSeq, 5)}`,
    patientId,
    clientId,
    referringProviderId: providerId,
    collectionSiteId: siteId,
    destinationFacilityId: "FAC-DEMO-001",
    priority: arc.priority,
    status: cfg.order,
    orderedAt: t(0),
    collectedAt: cfg.m.collected ? t(25) : undefined,
    receivedAt: cfg.m.received ? t(45) : undefined,
    clinicalNote:
      arc.stage === "cancelled"
        ? arc.cancelReason
        : arc.priority === "stat"
          ? "STAT — clinical correlation requested. (Demo note.)"
          : undefined,
    orderedTestIds: orderTestIds,
    specimenIds: orderSpecimenIds,
    createdById: "USR-DEMO-008",
  });

  // Report for released/amended orders, over that order's results.
  if (cfg.report) {
    const orderResultIds = results
      .filter((r) => orderTestIds.includes(r.orderedTestId))
      .map((r) => r.id);
    reports.push({
      id: `RPT-DEMO-${pad(++rptSeq, 4)}`,
      orderId,
      resultIds: orderResultIds,
      status: cfg.report,
      generatedAt: t(215),
      releasedAt: t(220),
      version: cfg.report === "amended" ? 2 : 1,
    });
  }
});

export const ORDERS: readonly Order[] = orders;
export const ORDERED_TESTS: readonly OrderedTest[] = orderedTests;
export const SPECIMENS: readonly Specimen[] = specimens;
export const ALIQUOTS: readonly Aliquot[] = aliquots;
export const WORK_ITEMS: readonly WorkItem[] = workItems;
export const RESULTS: readonly Result[] = results;
export const REPORTS: readonly Report[] = reports;
