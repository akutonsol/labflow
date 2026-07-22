import { X } from "lucide-react";
import { Button } from "../../../../components/ui/index.js";
import type { TestOption } from "../model/types.js";

export interface SelectedTestsSummaryProps {
  selected: readonly TestOption[];
  onRemove: (testId: string) => void;
  onClear: () => void;
}

/**
 * Compact summary of the currently selected tests, with per-chip removal and a
 * "Clear selected tests" action. Chips wrap; long names wrap safely.
 */
export function SelectedTestsSummary({
  selected,
  onRemove,
  onClear,
}: SelectedTestsSummaryProps) {
  return (
    <div className="flex flex-col gap-2 rounded-card border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-fg">
          <span className="font-numeric tabular-nums">{selected.length}</span>{" "}
          {selected.length === 1 ? "test" : "tests"} selected
        </p>
        {selected.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear selected tests
          </Button>
        ) : null}
      </div>
      {selected.length === 0 ? (
        <p className="text-xs text-fg-subtle">No tests selected yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {selected.map((t) => (
            <li key={t.id}>
              <span className="flex items-center gap-1.5 rounded-pill border border-border bg-surface-sunken py-1 pl-2.5 pr-1 text-xs">
                <span className="text-fg">
                  <span className="font-medium">{t.code}</span> · {t.name}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(t.id)}
                  aria-label={`Remove ${t.name}`}
                  className="flex size-4 items-center justify-center rounded-full text-fg-subtle hover:bg-hover hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
