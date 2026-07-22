import { CircleCheck } from "lucide-react";
import { Button } from "../../../../components/ui/index.js";

export interface CriticalAcknowledgmentCompletionProps {
  /** Reset local stage/form state (does not change the model, URL, or dataset). */
  onReturn: () => void;
  /** Navigate to the Results Registry. */
  onViewRegistry: () => void;
  /** Navigate to the Result Entry Workbench for the selected result's work item. */
  onViewWorkbench: () => void;
  /** Ref so focus can move to the completion heading. */
  headingRef?: React.Ref<HTMLHeadingElement>;
}

/**
 * Completion stage — an honest, non-persistent end state. It never implies an
 * acknowledgment or a communication occurred: no toast, no recorded id, no status
 * change. The heading is focusable so the change is announced politely.
 */
export function CriticalAcknowledgmentCompletion({
  onReturn,
  onViewRegistry,
  onViewWorkbench,
  headingRef,
}: CriticalAcknowledgmentCompletionProps) {
  return (
    <section
      aria-label="Demonstration complete"
      className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <CircleCheck className="size-5 text-success" aria-hidden="true" />
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="text-base font-semibold text-fg focus-visible:outline-none"
        >
          Demonstration complete
        </h3>
      </div>
      <p
        className="rounded-control border border-border bg-surface-sunken px-3 py-2.5 text-sm text-fg-muted"
        aria-live="polite"
      >
        No acknowledgment was recorded, no result or workflow status was
        changed, no audit event was created, and no notification was sent.
      </p>
      <div className="flex flex-wrap items-center gap-3 border-t border-divider pt-4">
        <Button variant="primary" onClick={onReturn}>
          Return to workspace
        </Button>
        <Button variant="secondary" onClick={onViewRegistry}>
          View Results Registry
        </Button>
        <Button variant="ghost" onClick={onViewWorkbench}>
          View result workbench
        </Button>
      </div>
    </section>
  );
}
