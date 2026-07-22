import { Info } from "lucide-react";
import { DescriptionList } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  ResultInterpretationBadge,
} from "../../../../components/status/index.js";
import { LaboratoryValue } from "../../../../components/display/index.js";
import type { CriticalResultRow } from "../model/types.js";
import type { AcknowledgmentDraft } from "../model/index.js";

/**
 * Review stage — a local, read-only summary of the acknowledgment demonstration.
 * It restates that nothing is saved, recorded, or sent. No recipient, response, or
 * communication is shown because none is collected.
 */
export function CriticalAcknowledgmentReview({
  row,
  draft,
}: {
  row: CriticalResultRow;
  draft: AcknowledgmentDraft;
}) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold text-fg">
        Review acknowledgment demonstration
      </h3>

      <div className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-4">
        <Info
          className="mt-0.5 size-4 shrink-0 text-fg-subtle"
          aria-hidden="true"
        />
        <p className="text-sm text-fg-muted">
          This review is local to the browser page. Nothing will be saved,
          recorded, acknowledged, or sent.
        </p>
      </div>

      <DescriptionList
        columns={2}
        items={[
          { term: "Result", children: row.resultId },
          {
            term: "Test",
            children: `${row.testCode} · ${row.testName}`,
          },
          {
            term: "Value",
            children: (
              <LaboratoryValue
                value={row.value}
                unit={row.valueUnit ?? undefined}
                size="sm"
              />
            ),
          },
          {
            term: "Interpretation",
            children: (
              <ResultInterpretationBadge interpretation={row.interpretation} />
            ),
          },
          {
            term: "Workflow status",
            children: (
              <WorkflowStatusBadge workflow="result" status={row.status} />
            ),
          },
          {
            term: "Demonstration note",
            children: draft.note.trim() || undefined,
          },
        ]}
      />
    </div>
  );
}
