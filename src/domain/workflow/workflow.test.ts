import { describe, it, expect } from "vitest";
import {
  WORKFLOWS,
  getAllowedTransitions,
  type WorkflowName,
} from "./transitions.js";
import { SEMANTIC_TONES } from "./metadata.js";
import {
  ORDER_PRIORITY_VALUES,
  ORDER_PRIORITY_METADATA,
  SPECIMEN_INTEGRITY_VALUES,
  SPECIMEN_INTEGRITY_METADATA,
  RESULT_INTERPRETATION_VALUES,
  RESULT_INTERPRETATION_METADATA,
  OPERATIONAL_EXCEPTION_VALUES,
  OPERATIONAL_EXCEPTION_METADATA,
} from "./classifications.js";

/** Canonical values transcribed from docs/WORKFLOW_STATES.md (the authority). */
const DOC_STATUS_VALUES: Record<WorkflowName, readonly string[]> = {
  order: ["draft", "received", "in-progress", "completed", "cancelled"],
  specimen: [
    "expected",
    "collected",
    "received",
    "accessioned",
    "in-processing",
    "completed",
    "rejected",
  ],
  workItem: [
    "queued",
    "assigned",
    "in-progress",
    "awaiting-review",
    "completed",
    "blocked",
  ],
  result: [
    "pending",
    "preliminary",
    "awaiting-review",
    "verified",
    "released",
    "amended",
  ],
  qualityControl: [
    "scheduled",
    "in-progress",
    "passed",
    "warning",
    "failed",
    "under-review",
  ],
  equipment: ["online", "busy", "maintenance", "warning", "offline"],
  inventory: [
    "in-stock",
    "low-stock",
    "expiring",
    "expired",
    "out-of-stock",
    "quarantined",
  ],
};

const WORKFLOW_NAMES = Object.keys(WORKFLOWS) as WorkflowName[];

/** Workflows whose transitions are entirely presentation-only. */
const FULLY_PRESENTATION_ONLY: WorkflowName[] = [
  "result",
  "equipment",
  "inventory",
];

describe.each(WORKFLOW_NAMES)("workflow: %s", (name) => {
  const wf = WORKFLOWS[name];
  const values = wf.values as readonly string[];
  const metadata = wf.metadata as Record<
    string,
    {
      value: string;
      tone: string;
      terminal: boolean;
      presentationOnlyTransition: boolean;
    }
  >;
  const transitions = wf.transitions as Record<string, readonly string[]>;

  it("machine values exactly match the documentation", () => {
    expect([...values].sort()).toEqual([...DOC_STATUS_VALUES[name]].sort());
  });

  it("has no duplicate status values", () => {
    expect(new Set(values).size).toBe(values.length);
  });

  it("has metadata for every status exactly once", () => {
    expect(Object.keys(metadata).sort()).toEqual([...values].sort());
    for (const v of values) expect(metadata[v]!.value).toBe(v);
  });

  it("uses only the constrained tone vocabulary", () => {
    for (const v of values) {
      expect(SEMANTIC_TONES).toContain(metadata[v]!.tone);
    }
  });

  it("only lists transition targets that exist", () => {
    for (const v of values) {
      for (const target of transitions[v] ?? []) {
        expect(values).toContain(target);
      }
    }
  });

  it("keeps terminal states and empty transitions consistent", () => {
    for (const v of values) {
      const terminal = metadata[v]!.terminal;
      const outgoing = transitions[v] ?? [];
      expect(outgoing.length === 0).toBe(terminal);
    }
  });

  it("labels presentation-only transitions correctly", () => {
    for (const v of values) {
      const flag = metadata[v]!.presentationOnlyTransition;
      if (FULLY_PRESENTATION_ONLY.includes(name)) {
        expect(flag).toBe(true);
      } else if (name === "qualityControl") {
        expect(flag).toBe(v === "under-review");
      } else {
        expect(flag).toBe(false);
      }
    }
  });
});

describe("getAllowedTransitions", () => {
  it("returns documented targets", () => {
    expect(getAllowedTransitions("order", "draft")).toEqual([
      "received",
      "cancelled",
    ]);
    expect(getAllowedTransitions("result", "verified")).toEqual([
      "released",
      "amended",
    ]);
    expect(getAllowedTransitions("order", "completed")).toEqual([]);
  });

  it("rejects unknown status at the schema boundary", () => {
    expect(() => getAllowedTransitions("order", "bogus")).toThrow();
  });
});

describe("classification metadata completeness", () => {
  const cases: ReadonlyArray<
    [
      string,
      readonly string[],
      Record<string, { value: string; tone: string; indicator: string }>,
    ]
  > = [
    ["order priority", ORDER_PRIORITY_VALUES, ORDER_PRIORITY_METADATA],
    [
      "specimen integrity",
      SPECIMEN_INTEGRITY_VALUES,
      SPECIMEN_INTEGRITY_METADATA,
    ],
    [
      "result interpretation",
      RESULT_INTERPRETATION_VALUES,
      RESULT_INTERPRETATION_METADATA,
    ],
    [
      "operational exception",
      OPERATIONAL_EXCEPTION_VALUES,
      OPERATIONAL_EXCEPTION_METADATA,
    ],
  ];

  it.each(cases)(
    "%s covers every value once with a valid tone + indicator",
    (_n, values, metadata) => {
      expect(Object.keys(metadata).sort()).toEqual([...values].sort());
      for (const v of values) {
        expect(metadata[v]!.value).toBe(v);
        expect(SEMANTIC_TONES).toContain(metadata[v]!.tone);
        expect(metadata[v]!.indicator.length).toBeGreaterThan(0);
      }
    },
  );
});
