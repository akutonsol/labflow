import * as React from "react";
import { cn } from "../../lib/cn.js";

export interface EntityIdentifierProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The stable identifier, e.g. "ORD-DEMO-00001". */
  value: string;
  /** Optional accessible context prefix, e.g. "Order". */
  label?: string;
  size?: "sm" | "md";
  /** Visually truncate with an ellipsis; the full value stays in the DOM. */
  truncate?: boolean;
}

const sizes = { sm: "text-xs", md: "text-sm" } as const;

/**
 * Renders a stable entity identifier in tabular numerals, legible in light and
 * dark. Not interactive and not entity-specific. When `truncate` is set the text
 * is clipped visually only — the full value remains present for screen readers
 * (and in a native tooltip). No copy action in this phase.
 */
export const EntityIdentifier = React.forwardRef<
  HTMLSpanElement,
  EntityIdentifierProps
>(
  (
    { value, label, size = "md", truncate = false, className, ...props },
    ref,
  ) => (
    <span
      ref={ref}
      aria-label={label ? `${label}: ${value}` : undefined}
      title={truncate ? value : undefined}
      className={cn(
        "inline-block max-w-full font-numeric tabular-nums tracking-tight text-fg-muted",
        truncate && "truncate align-bottom",
        sizes[size],
        className,
      )}
      {...props}
    >
      {value}
    </span>
  ),
);
EntityIdentifier.displayName = "EntityIdentifier";
