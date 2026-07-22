import * as React from "react";
import { cn } from "../../lib/cn.js";

export interface FormFieldRenderProps {
  /** id for the control (associate with the label). */
  id: string;
  /** Value for the control's `aria-describedby`. */
  describedBy: string | undefined;
  /** Whether the control is invalid (for `aria-invalid`). */
  invalid: boolean;
}

export interface FormFieldProps {
  /** Stable base id; the control uses it, description/error derive from it. */
  id: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  className?: string;
  /** Render the control, wired with the returned id/describedBy/invalid. */
  children: (props: FormFieldRenderProps) => React.ReactNode;
}

/**
 * A domain-agnostic labelled form field. Owns the label/description/error markup
 * and wires `aria-describedby` (+ `aria-invalid`) onto the control via a render
 * prop, so every field is announced correctly. Semantic tokens only.
 */
export function FormField({
  id,
  label,
  description,
  error,
  required = false,
  className,
  children,
}: FormFieldProps) {
  const descriptionId = description ? `${id}-desc` : undefined;
  const requiredId = required ? `${id}-req` : undefined;
  const errorId = error ? `${id}-err` : undefined;
  // "Required" is announced via aria-describedby so the visible `<label>` text
  // stays exactly the field name (asterisk is decorative).
  const describedBy =
    [descriptionId, requiredId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="flex items-center gap-1">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          {label}
        </label>
        {required ? (
          <span className="text-danger" aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      {required ? (
        <span id={requiredId} className="sr-only">
          Required
        </span>
      ) : null}
      {description ? (
        <p id={descriptionId} className="text-xs text-fg-muted">
          {description}
        </p>
      ) : null}
      {children({ id, describedBy, invalid: Boolean(error) })}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
