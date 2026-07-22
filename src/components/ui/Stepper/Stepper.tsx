import { Check } from "lucide-react";
import { cn } from "../../../lib/cn.js";

export interface StepperStep {
  label: string;
}

export interface StepperProps {
  steps: readonly StepperStep[];
  /** Zero-based index of the current step. */
  currentIndex: number;
  /** Highest zero-based step index the user may jump to (reached so far). */
  maxReachableIndex: number;
  /** Navigate to a reachable step. When omitted, steps are non-interactive. */
  onStepSelect?: (index: number) => void;
  /** Accessible name for the ordered list. */
  label: string;
  className?: string;
}

/**
 * Accessible progress stepper — an ordered list (NOT a tablist). The current
 * step is marked `aria-current="step"`; completed steps show a check icon and
 * (when reachable) are real buttons; upcoming steps are plain, non-interactive
 * text. State never relies on color alone (number/check + weight + aria).
 * Wraps at narrow widths, so no horizontal overflow at 360px.
 */
export function Stepper({
  steps,
  currentIndex,
  maxReachableIndex,
  onStepSelect,
  label,
  className,
}: StepperProps) {
  return (
    <nav aria-label={label}>
      <ol
        className={cn("flex flex-wrap items-center gap-x-2 gap-y-2", className)}
      >
        {steps.map((step, i) => {
          const completed = i < currentIndex;
          const current = i === currentIndex;
          const reachable = i <= maxReachableIndex && !current;
          const marker = completed ? (
            <Check className="size-3.5" aria-hidden="true" />
          ) : (
            <span aria-hidden="true">{i + 1}</span>
          );
          const inner = (
            <span
              className={cn(
                "flex items-center gap-2 rounded-pill border px-3 py-1.5 text-sm font-medium",
                current
                  ? "border-brand bg-brand-subtle text-brand-text"
                  : completed
                    ? "border-border bg-surface text-fg"
                    : "border-border bg-surface text-fg-subtle",
              )}
            >
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                  current
                    ? "bg-brand text-fg-on-brand"
                    : completed
                      ? "bg-success text-fg-on-brand"
                      : "bg-surface-sunken text-fg-subtle",
                )}
              >
                {marker}
              </span>
              <span className="whitespace-nowrap">{step.label}</span>
            </span>
          );
          return (
            <li key={step.label} className="flex items-center">
              {reachable && onStepSelect ? (
                <button
                  type="button"
                  onClick={() => onStepSelect(i)}
                  className="rounded-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {inner}
                </button>
              ) : (
                <span aria-current={current ? "step" : undefined}>{inner}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
