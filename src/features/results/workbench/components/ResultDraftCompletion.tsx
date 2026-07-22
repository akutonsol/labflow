import { CircleCheck } from "lucide-react";
import { Button } from "../../../../components/ui/index.js";

export interface ResultDraftCompletionProps {
  /** Reset local stage/draft state (does not change the model, URL, or dataset). */
  onReturn: () => void;
  /** Navigate to the Results Registry. */
  onViewRegistry: () => void;
  /** Navigate to the Work-item Detail. */
  onViewWorkItem: () => void;
  /** Ref so focus can move to the completion heading. */
  headingRef?: React.Ref<HTMLHeadingElement>;
}

/**
 * Completion stage — an honest, non-persistent end state. It never implies a
 * result was submitted: no toast, no created id, no status change. The heading is
 * focusable so the change is announced politely. Actions only navigate or reset
 * local state.
 */
export function ResultDraftCompletion({
  onReturn,
  onViewRegistry,
  onViewWorkItem,
  headingRef,
}: ResultDraftCompletionProps) {
  return (
    <section
      aria-label="Demonstration complete"
      className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <CircleCheck className="size-5 text-success" aria-hidden="true" />
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-base font-semibold text-fg focus-visible:outline-none"
        >
          Demonstration complete
        </h2>
      </div>
      <p
        className="rounded-control border border-border bg-surface-sunken px-3 py-2.5 text-sm text-fg-muted"
        aria-live="polite"
      >
        No result was created or changed, no workflow status was updated, and no
        network request or notification was sent.
      </p>
      <div className="flex flex-wrap items-center gap-3 border-t border-divider pt-4">
        <Button variant="primary" onClick={onReturn}>
          Return to workbench
        </Button>
        <Button variant="secondary" onClick={onViewRegistry}>
          View Results Registry
        </Button>
        <Button variant="ghost" onClick={onViewWorkItem}>
          View work item
        </Button>
      </div>
    </section>
  );
}
