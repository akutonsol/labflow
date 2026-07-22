import { cn } from "../../../lib/cn.js";

export interface LoadingStateProps {
  /** Accessible + visible label. */
  label?: string;
  variant?: "panel" | "compact" | "inline";
  /** Hide the label visually but keep it for assistive tech. */
  visuallyHiddenLabel?: boolean;
  className?: string;
}

function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn("animate-spin motion-reduce:animate-none", className)}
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

/**
 * Accessible loading indicator (`role="status"`, polite live region). Restrained
 * spinner that stops under `prefers-reduced-motion`.
 */
export function LoadingState({
  label = "Loading…",
  variant = "panel",
  visuallyHiddenLabel = false,
  className,
}: LoadingStateProps) {
  const layout =
    variant === "inline"
      ? "inline-flex items-center gap-2"
      : cn(
          "flex flex-col items-center justify-center gap-2 text-center",
          variant === "compact" ? "px-4 py-8" : "px-6 py-14",
        );
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(layout, "text-fg-muted", className)}
    >
      <Spinner className="size-5 text-fg-subtle" />
      <span className={cn("text-sm", visuallyHiddenLabel && "sr-only")}>
        {label}
      </span>
    </div>
  );
}
