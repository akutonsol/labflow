import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  WorkflowStatusBadge,
  type WorkflowStatusBadgeProps,
} from "./WorkflowStatusBadge.js";
import { PriorityBadge } from "./PriorityBadge.js";
import { SpecimenIntegrityBadge } from "./SpecimenIntegrityBadge.js";
import { ResultInterpretationBadge } from "./ResultInterpretationBadge.js";
import { OperationalExceptionBadge } from "./OperationalExceptionBadge.js";
import { TONE_PRESENTATION } from "./presentation.js";
import {
  SEMANTIC_TONES,
  WORKFLOWS,
  ORDER_STATUS_VALUES,
  SPECIMEN_STATUS_VALUES,
  WORK_ITEM_STATUS_VALUES,
  RESULT_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_VALUES,
  EQUIPMENT_STATUS_VALUES,
  INVENTORY_STATUS_VALUES,
  ORDER_PRIORITY_VALUES,
  ORDER_PRIORITY_METADATA,
  SPECIMEN_INTEGRITY_VALUES,
  SPECIMEN_INTEGRITY_METADATA,
  RESULT_INTERPRETATION_VALUES,
  RESULT_INTERPRETATION_METADATA,
  OPERATIONAL_EXCEPTION_VALUES,
  OPERATIONAL_EXCEPTION_METADATA,
  type WorkflowName,
} from "../../domain/definitions.js";

const WORKFLOW_CASES: ReadonlyArray<[WorkflowName, readonly string[]]> = [
  ["order", ORDER_STATUS_VALUES],
  ["specimen", SPECIMEN_STATUS_VALUES],
  ["workItem", WORK_ITEM_STATUS_VALUES],
  ["result", RESULT_STATUS_VALUES],
  ["qualityControl", QUALITY_CONTROL_STATUS_VALUES],
  ["equipment", EQUIPMENT_STATUS_VALUES],
  ["inventory", INVENTORY_STATUS_VALUES],
];

function renderWorkflow(workflow: WorkflowName, status: string) {
  return render(
    <WorkflowStatusBadge
      {...({ workflow, status } as WorkflowStatusBadgeProps)}
    />,
  );
}

describe.each(WORKFLOW_CASES)(
  "WorkflowStatusBadge — %s",
  (workflow, values) => {
    it.each(values)("renders %s with its domain label", (status) => {
      const meta = (
        WORKFLOWS[workflow].metadata as Record<string, { label: string }>
      )[status]!;
      const { unmount } = renderWorkflow(workflow, status);
      expect(screen.getByText(meta.label)).toBeInTheDocument();
      unmount();
    });
  },
);

describe("presentation mapping completeness", () => {
  it("maps every domain tone to a presentation", () => {
    for (const tone of SEMANTIC_TONES) {
      expect(TONE_PRESENTATION[tone]).toBeDefined();
      expect(TONE_PRESENTATION[tone].badge.length).toBeGreaterThan(0);
    }
  });

  it("every workflow status has a presentable (mapped) tone", () => {
    for (const [workflow, values] of WORKFLOW_CASES) {
      const meta = WORKFLOWS[workflow].metadata as Record<
        string,
        { tone: (typeof SEMANTIC_TONES)[number] }
      >;
      for (const status of values) {
        expect(SEMANTIC_TONES).toContain(meta[status]!.tone);
      }
    }
  });
});

describe("non-color cues", () => {
  it.each([
    ["specimen", "rejected"],
    ["qualityControl", "failed"],
    ["equipment", "offline"],
    ["inventory", "quarantined"],
    ["workItem", "blocked"],
  ] as const)("%s %s renders an icon (not color-only)", (workflow, status) => {
    const { container, unmount } = renderWorkflow(workflow, status);
    expect(container.querySelector("svg")).not.toBeNull();
    unmount();
  });

  it("critical result interpretations render an icon and explicit text", () => {
    for (const interp of ["critical-low", "critical-high"] as const) {
      const { container, unmount } = render(
        <ResultInterpretationBadge interpretation={interp} />,
      );
      expect(container.querySelector("svg")).not.toBeNull();
      unmount();
    }
    render(<ResultInterpretationBadge interpretation="critical-low" />);
    expect(screen.getByText("Critical low")).toBeInTheDocument();
  });
});

describe("PriorityBadge", () => {
  it.each(ORDER_PRIORITY_VALUES)("renders %s", (priority) => {
    const { unmount } = render(<PriorityBadge priority={priority} />);
    expect(
      screen.getByText(ORDER_PRIORITY_METADATA[priority].label),
    ).toBeInTheDocument();
    unmount();
  });

  it("keeps STAT distinct from Urgent (label + icon)", () => {
    const stat = render(<PriorityBadge priority="stat" />);
    expect(screen.getByText("STAT")).toBeInTheDocument();
    expect(stat.container.querySelector("svg")).not.toBeNull();
    stat.unmount();
    render(<PriorityBadge priority="urgent" />);
    expect(screen.getByText("Urgent")).toBeInTheDocument();
    expect(screen.queryByText("STAT")).not.toBeInTheDocument();
  });
});

describe("SpecimenIntegrityBadge", () => {
  it.each(SPECIMEN_INTEGRITY_VALUES)("renders %s", (integrity) => {
    const { unmount } = render(
      <SpecimenIntegrityBadge integrity={integrity} />,
    );
    expect(
      screen.getByText(SPECIMEN_INTEGRITY_METADATA[integrity].label),
    ).toBeInTheDocument();
    unmount();
  });
});

describe("ResultInterpretationBadge", () => {
  it.each(RESULT_INTERPRETATION_VALUES)("renders %s", (interp) => {
    const { unmount } = render(
      <ResultInterpretationBadge interpretation={interp} />,
    );
    expect(
      screen.getByText(RESULT_INTERPRETATION_METADATA[interp].label),
    ).toBeInTheDocument();
    unmount();
  });
});

describe("OperationalExceptionBadge", () => {
  it.each(OPERATIONAL_EXCEPTION_VALUES)("renders %s", (exception) => {
    const { unmount } = render(
      <OperationalExceptionBadge exception={exception} />,
    );
    expect(
      screen.getByText(OPERATIONAL_EXCEPTION_METADATA[exception].label),
    ).toBeInTheDocument();
    unmount();
  });

  it("renders nothing when there is no exception", () => {
    const { container } = render(
      <OperationalExceptionBadge exception={null} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
