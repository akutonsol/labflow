import * as React from "react";
import { cn } from "../../lib/cn.js";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
  /** When set with `maxLength`, renders an associated character counter. */
  showCount?: boolean;
  /** Current value length (controlled) for the counter. */
  currentLength?: number;
}

/** Domain-agnostic textarea with an optional character counter. Forwards ref. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      invalid = false,
      showCount = false,
      currentLength,
      className,
      maxLength,
      id,
      ...props
    },
    ref,
  ) => {
    const countId = showCount && id ? `${id}-count` : undefined;
    return (
      <div className="flex flex-col gap-1">
        <textarea
          ref={ref}
          id={id}
          maxLength={maxLength}
          aria-invalid={invalid || undefined}
          aria-describedby={
            [props["aria-describedby"], countId].filter(Boolean).join(" ") ||
            undefined
          }
          className={cn(
            "min-h-20 w-full rounded-control border bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            invalid ? "border-danger" : "border-border",
            className,
          )}
          {...props}
        />
        {showCount && maxLength ? (
          <p
            id={countId}
            className="self-end text-xs tabular-nums text-fg-subtle"
            aria-live="polite"
          >
            {currentLength ?? 0} / {maxLength}
          </p>
        ) : null}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";
