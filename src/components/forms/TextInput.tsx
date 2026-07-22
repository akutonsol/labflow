import * as React from "react";
import { cn } from "../../lib/cn.js";

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

const base =
  "w-full rounded-control border bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-fg-subtle";

/** Domain-agnostic text-style input. Semantic tokens; forwards its ref. */
export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  ({ invalid = false, className, type = "text", ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      aria-invalid={invalid || undefined}
      className={cn(
        base,
        invalid ? "border-danger" : "border-border",
        className,
      )}
      {...props}
    />
  ),
);
TextInput.displayName = "TextInput";
