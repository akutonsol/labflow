import * as React from "react";
import { cn } from "../../../lib/cn.js";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual emphasis. Defaults to `primary`. */
  variant?: Variant;
  /** Control height / padding. Defaults to `md`. */
  size?: Size;
  /**
   * Shows a spinner and marks the button busy. The button is disabled while
   * loading; `aria-busy` is set so assistive tech announces the state, and the
   * visible label is retained (not replaced) so context is never lost.
   */
  loading?: boolean;
  /** Optional leading icon. Pass any element — no icon library is required. */
  leadingIcon?: React.ReactNode;
  /** Optional trailing icon. */
  trailingIcon?: React.ReactNode;
}

const base = cn(
  "inline-flex items-center justify-center font-medium rounded-control select-none",
  "transition-[background-color,color,border-color] duration-fast ease-standard",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
  "disabled:opacity-60 disabled:pointer-events-none",
);

const variants: Record<Variant, string> = {
  primary:
    "bg-brand text-fg-on-brand hover:bg-brand-hover active:bg-brand-active",
  secondary:
    "bg-surface text-fg border border-border hover:border-border-strong hover:bg-hover",
  ghost: "bg-transparent text-fg hover:bg-hover",
  danger: "bg-danger text-fg-on-brand hover:brightness-95 active:brightness-90",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-base gap-2",
};

function Spinner() {
  return (
    <svg
      className="animate-spin size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-90"
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      leadingIcon,
      trailingIcon,
      disabled,
      className,
      children,
      type,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type ?? "button"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {loading ? <Spinner /> : leadingIcon}
      {children}
      {!loading && trailingIcon}
    </button>
  ),
);
Button.displayName = "Button";
