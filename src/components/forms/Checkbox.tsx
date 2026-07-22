import * as React from "react";
import { cn } from "../../lib/cn.js";

export interface CheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  /** The visible label content (fully associated with the input). */
  label: React.ReactNode;
  /** Optional supporting text beneath the label. */
  description?: React.ReactNode;
  invalid?: boolean;
}

/**
 * A native checkbox with a complete, associated label (and optional
 * description). Semantic tokens; forwards its ref. Clicking the label toggles
 * the box; the whole row is a valid label target.
 */
export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, invalid = false, className, id, ...props }, ref) => {
    const descId = description && id ? `${id}-desc` : undefined;
    return (
      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-control border border-border bg-surface px-3 py-2.5 hover:bg-hover has-[:checked]:border-brand has-[:checked]:bg-brand-subtle",
          className,
        )}
      >
        <input
          ref={ref}
          id={id}
          type="checkbox"
          aria-invalid={invalid || undefined}
          aria-describedby={descId}
          className="mt-0.5 size-4 shrink-0 rounded-sm border-border text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          {...props}
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm text-fg">{label}</span>
          {description ? (
            <span id={descId} className="text-xs text-fg-muted">
              {description}
            </span>
          ) : null}
        </span>
      </label>
    );
  },
);
Checkbox.displayName = "Checkbox";
