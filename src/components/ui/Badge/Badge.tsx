import * as React from "react";
import { cn } from "../../../lib/cn.js";

type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Color intent. Defaults to `neutral`. */
  tone?: Tone;
  /** Optional leading dot for status-style badges. */
  withDot?: boolean;
}

const toneClass: Record<Tone, string> = {
  neutral: "bg-surface-sunken text-fg-muted",
  brand: "bg-brand-subtle text-brand-text",
  success: "bg-success-subtle text-success",
  warning: "bg-warning-subtle text-warning",
  danger: "bg-danger-subtle text-danger",
  info: "bg-info-subtle text-info",
};

const dotClass: Record<Tone, string> = {
  neutral: "bg-fg-subtle",
  brand: "bg-brand",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  (
    { tone = "neutral", withDot = false, className, children, ...props },
    ref,
  ) => (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-xs font-medium",
        toneClass[tone],
        className,
      )}
      {...props}
    >
      {withDot ? (
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full", dotClass[tone])}
        />
      ) : null}
      {children}
    </span>
  ),
);
Badge.displayName = "Badge";
