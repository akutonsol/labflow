import { Info } from "lucide-react";

/**
 * A visible, restrained (non-alarmist) demonstration-data notice shown near the
 * registry — never only in a tooltip or footer. It states plainly that the
 * fictional values are not diagnostic results, medical advice, or clinically
 * validated reference data.
 */
export function ResultDemoNotice() {
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-4"
    >
      <Info
        className="mt-0.5 size-4 shrink-0 text-fg-subtle"
        aria-hidden="true"
      />
      <p className="text-sm text-fg-muted">
        These fictional values demonstrate interface presentation only. They are
        not diagnostic results, medical advice, or clinically validated
        reference data.
      </p>
    </div>
  );
}
