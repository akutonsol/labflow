import { Info, TriangleAlert } from "lucide-react";
import { DescriptionList } from "../../../../components/ui/index.js";
import { ResultInterpretationBadge } from "../../../../components/status/index.js";
import type { ResultInterpretation } from "../../../../domain/definitions.js";
import type { ResultWorkbenchModel } from "../model/types.js";
import type { ResultDraft } from "../model/index.js";

const KIND_LABEL: Record<string, string> = {
  numeric: "Numeric",
  textual: "Textual",
  qualitative: "Qualitative",
};

function isCritical(i: ResultDraft["interpretation"]): boolean {
  return i === "critical-low" || i === "critical-high";
}

/**
 * Review stage — a local, read-only summary of the draft. It restates that
 * nothing is saved or submitted. A critical interpretation shows a restrained
 * fictional-data reminder (not an alarm workflow, not an acknowledgement).
 */
export function ResultDraftReview({
  model,
  draft,
}: {
  model: ResultWorkbenchModel;
  draft: ResultDraft;
}) {
  const { context } = model;
  const valueText = draft.value.trim() || "—";
  const unitText = draft.unit.trim();

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-sm font-semibold text-fg">
        Review demonstration draft
      </h2>

      <div className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-4">
        <Info
          className="mt-0.5 size-4 shrink-0 text-fg-subtle"
          aria-hidden="true"
        />
        <p className="text-sm text-fg-muted">
          This review is local to the browser page. Nothing will be saved or
          submitted.
        </p>
      </div>

      <DescriptionList
        columns={2}
        items={[
          { term: "Work item", children: context.workItemId },
          {
            term: "Test",
            children: `${context.testCode} · ${context.testName}`,
          },
          { term: "Specimen", children: context.accessionNumber },
          {
            term: "Value kind",
            children: KIND_LABEL[draft.valueKind] ?? "—",
          },
          {
            term: "Value",
            children: unitText ? `${valueText} ${unitText}` : valueText,
          },
          {
            term: "Interpretation",
            children:
              draft.interpretation === "" ? (
                "—"
              ) : (
                <ResultInterpretationBadge
                  interpretation={draft.interpretation as ResultInterpretation}
                />
              ),
          },
          {
            term: "Reference context",
            children:
              context.referenceRangeDisplay ?? "Reference range not displayed",
          },
          {
            term: "Demonstration note",
            children: draft.note.trim() || undefined,
          },
        ]}
      />

      {isCritical(draft.interpretation) ? (
        <div className="flex items-start gap-3 rounded-card border border-warning-subtle bg-warning-subtle p-4">
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          <p className="text-sm text-warning">
            This draft carries a critical interpretation. In this template that
            is fictional demonstration content only — no critical-value alert,
            acknowledgement, or notification occurs.
          </p>
        </div>
      ) : null}
    </div>
  );
}
