import { CircleCheck } from "lucide-react";
import { Button } from "../../../../components/ui/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import type { AccessioningRow } from "../model/index.js";

export interface AccessioningCompletionProps {
  row: AccessioningRow;
  /** Reset the local form/completion state (does not change the model or URL). */
  onReturn: () => void;
  /** Navigate to the specimen list. */
  onViewList: () => void;
  /** Ref so focus can move to the completion heading. */
  headingRef?: React.Ref<HTMLHeadingElement>;
}

/**
 * Honest completion panel. It states plainly that **nothing changed** — no
 * status, accession number, label, or network request. There is no operational
 * success claim. "Return to workspace" resets only local state.
 */
export function AccessioningCompletion({
  row,
  onReturn,
  onViewList,
  headingRef,
}: AccessioningCompletionProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-2">
        <CircleCheck
          className="mt-0.5 size-5 shrink-0 text-success"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-1">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="text-base font-semibold text-fg focus-visible:outline-none"
          >
            Demonstration complete
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-fg-muted">
            <span>Specimen</span>
            <EntityIdentifier value={row.accessionNumber} size="sm" />
            <span>· {row.specimenTypeLabel}</span>
          </p>
        </div>
      </div>

      <p className="rounded-control border border-border bg-surface-sunken px-3 py-2.5 text-sm text-fg-muted">
        Demonstration complete. No specimen record was changed, no accession
        number was created, no label was printed, and no network request was
        made.
      </p>

      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={onReturn}>
          Return to workspace
        </Button>
        <Button variant="secondary" onClick={onViewList}>
          View specimen list
        </Button>
      </div>
    </div>
  );
}
