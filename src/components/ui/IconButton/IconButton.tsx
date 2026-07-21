import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../../../lib/cn.js";

type Variant = "ghost" | "secondary";
type Size = "sm" | "md";

export interface IconButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label"
> {
  /** The icon component to render. */
  icon: LucideIcon;
  /** Required accessible name (becomes aria-label — never relies on title alone). */
  label: string;
  variant?: Variant;
  size?: Size;
  /** Reflects an active/pressed state (e.g. an open menu trigger). */
  active?: boolean;
}

const base = cn(
  "inline-flex shrink-0 items-center justify-center rounded-control",
  "transition-colors duration-fast ease-standard motion-reduce:transition-none",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
  "disabled:opacity-60 disabled:pointer-events-none",
);

const variants: Record<Variant, string> = {
  ghost: "text-fg-muted hover:bg-hover hover:text-fg",
  secondary:
    "border border-border bg-surface text-fg hover:border-border-strong hover:bg-hover",
};

// Sizes meet a comfortable touch target for icon-only controls.
const sizes: Record<Size, string> = {
  sm: "size-8",
  md: "size-10",
};

const iconSize: Record<Size, string> = {
  sm: "size-4",
  md: "size-5",
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      icon: Icon,
      label,
      variant = "ghost",
      size = "md",
      active = false,
      className,
      type,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type ?? "button"}
      aria-label={label}
      className={cn(
        base,
        variants[variant],
        sizes[size],
        active && "bg-hover text-fg",
        className,
      )}
      {...props}
    >
      <Icon className={iconSize[size]} aria-hidden="true" />
    </button>
  ),
);
IconButton.displayName = "IconButton";
