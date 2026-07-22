import type { LucideIcon } from "lucide-react";
import { cn } from "../../../lib/cn.js";

export interface EmptyStateProps {
  /** Optional decorative icon (rendered aria-hidden). */
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Rendered only when provided (no action appears without a real handler/link). */
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  /** `panel` for a full region; `compact` for inside a table body. */
  variant?: "panel" | "compact";
  /** Heading level for the title (default 3) — avoids introducing another h1. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/**
 * A domain-agnostic empty state. No default copy or sales language — the title
 * and description come from the caller. Actions render only when provided.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  variant = "panel",
  headingLevel = 3,
  className,
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const compact = variant === "compact";
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "gap-2 px-4 py-8" : "gap-3 px-6 py-14",
        className,
      )}
    >
      {Icon ? (
        <span
          className={cn(
            "flex items-center justify-center rounded-card bg-surface-sunken text-fg-subtle",
            compact ? "size-9" : "size-12",
          )}
        >
          <Icon className={compact ? "size-4" : "size-6"} aria-hidden="true" />
        </span>
      ) : null}
      <Heading className="text-sm font-medium text-fg">{title}</Heading>
      {description ? (
        <p className="max-w-md text-sm text-fg-muted">{description}</p>
      ) : null}
      {primaryAction || secondaryAction ? (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {secondaryAction}
          {primaryAction}
        </div>
      ) : null}
    </div>
  );
}
