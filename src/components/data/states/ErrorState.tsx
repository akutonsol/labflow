import { TriangleAlert } from "lucide-react";
import { Button } from "../../ui/index.js";
import { cn } from "../../../lib/cn.js";

export interface ErrorStateProps {
  title?: string;
  description?: string;
  /** A retry control appears ONLY when a handler is provided. */
  onRetry?: () => void;
  retryLabel?: string;
  /** Optional reference string for a buyer's integration (not a stack trace). */
  reference?: string;
  variant?: "panel" | "compact";
  /** When true, announces via role="alert" (use sparingly). */
  live?: boolean;
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/**
 * A restrained, non-destructive error state. It never shows a raw stack trace,
 * and it only offers retry when a real handler exists. Live-region behavior is
 * opt-in to avoid over-announcing.
 */
export function ErrorState({
  title = "Something went wrong",
  description = "This content couldn't be loaded.",
  onRetry,
  retryLabel = "Try again",
  reference,
  variant = "panel",
  live = false,
  headingLevel = 3,
  className,
}: ErrorStateProps) {
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const compact = variant === "compact";
  return (
    <div
      role={live ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "gap-2 px-4 py-8" : "gap-3 px-6 py-14",
        className,
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-card bg-danger-subtle text-danger",
          compact ? "size-9" : "size-12",
        )}
      >
        <TriangleAlert
          className={compact ? "size-4" : "size-6"}
          aria-hidden="true"
        />
      </span>
      <Heading className="text-sm font-medium text-fg">{title}</Heading>
      {description ? (
        <p className="max-w-md text-sm text-fg-muted">{description}</p>
      ) : null}
      {reference ? (
        <p className="font-numeric text-xs text-fg-subtle">Ref: {reference}</p>
      ) : null}
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-1"
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
