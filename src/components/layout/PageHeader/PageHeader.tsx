import * as React from "react";
import { cn } from "../../../lib/cn.js";

export interface PageHeaderProps {
  /** The page title — rendered as the single <h1> for the route. */
  title: string;
  /** Optional supporting description beneath the title. */
  description?: string;
  /** Optional small label above the title. */
  eyebrow?: string;
  /** Optional status element (e.g. a Badge) shown beside the title. */
  status?: React.ReactNode;
  /** Optional emphasized action (right-aligned on wide screens). */
  primaryAction?: React.ReactNode;
  /** Optional lower-emphasis actions rendered before the primary action. */
  secondaryActions?: React.ReactNode;
  className?: string;
}

/**
 * Reusable page header. Guarantees exactly one <h1> per route, wraps actions
 * responsively, and makes no assumptions about any specific module.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  status,
  primaryAction,
  secondaryActions,
  className,
}: PageHeaderProps) {
  const hasActions = Boolean(primaryAction || secondaryActions);
  return (
    <header
      className={cn(
        "flex flex-col gap-4 pb-6 md:flex-row md:items-start md:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow ? (
          <span className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            {eyebrow}
          </span>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            {title}
          </h1>
          {status}
        </div>
        {description ? (
          <p className="max-w-2xl text-sm text-fg-muted">{description}</p>
        ) : null}
      </div>
      {hasActions ? (
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          {secondaryActions}
          {primaryAction}
        </div>
      ) : null}
    </header>
  );
}
