import * as React from "react";
import { cn } from "../../../lib/cn.js";

type Variant = "default" | "raised" | "outlined";
type Padding = "none" | "sm" | "md" | "lg";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * - `default`  — surface with a quiet border and small elevation
   * - `raised`   — stronger elevation for floating panels
   * - `outlined` — border only, no elevation
   */
  variant?: Variant;
  /** Inner padding. Defaults to `md`. */
  padding?: Padding;
}

const variants: Record<Variant, string> = {
  default: "bg-surface border border-border shadow-sm",
  raised: "bg-surface-raised border border-border shadow-md",
  outlined: "bg-surface border border-border",
};

const paddings: Record<Padding, string> = {
  none: "p-0",
  sm: "p-3",
  md: "p-5",
  lg: "p-6",
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ variant = "default", padding = "md", className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-card text-fg",
        variants[variant],
        paddings[padding],
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";
