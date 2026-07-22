import * as React from "react";
import { TriangleAlert } from "lucide-react";
import { cn } from "../../lib/cn.js";

export interface FormErrorSummaryItem {
  /** The message to show. */
  message: string;
  /** Optional id of the field to focus/scroll to when the item is clicked. */
  fieldId?: string;
}

export interface FormErrorSummaryProps {
  /** Heading, e.g. "Please fix the following". */
  title?: string;
  items: readonly FormErrorSummaryItem[];
  /** Focus/scroll to a field by id. */
  onFocusField?: (fieldId: string) => void;
  className?: string;
}

/**
 * A restrained error summary shown after a failed step/submit. It is a focusable
 * region (`role="alert"`, `tabIndex=-1`) so callers can move focus to it; each
 * item can link to its field. Renders nothing when there are no errors. No stack
 * traces.
 */
export const FormErrorSummary = React.forwardRef<
  HTMLDivElement,
  FormErrorSummaryProps
>(
  (
    { title = "Please fix the following", items, onFocusField, className },
    ref,
  ) => {
    if (items.length === 0) return null;
    return (
      <div
        ref={ref}
        role="alert"
        tabIndex={-1}
        className={cn(
          "flex flex-col gap-2 rounded-card border border-danger bg-danger-subtle px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        <p className="flex items-center gap-2 text-sm font-semibold text-danger">
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {title}
        </p>
        <ul className="flex list-disc flex-col gap-1 pl-8 text-sm text-danger">
          {items.map((item, i) => (
            <li key={i}>
              {item.fieldId && onFocusField ? (
                <button
                  type="button"
                  onClick={() => onFocusField(item.fieldId!)}
                  className="rounded-sm text-left underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.message}
                </button>
              ) : (
                item.message
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  },
);
FormErrorSummary.displayName = "FormErrorSummary";
