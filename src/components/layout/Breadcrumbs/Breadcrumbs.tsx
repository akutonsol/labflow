import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { breadcrumbsFor } from "../../../app/navigation/navigation.js";
import { useBreadcrumbOverride } from "../../../app/breadcrumbs/useBreadcrumbs.js";
import type { BreadcrumbItem } from "../../../app/breadcrumbs/breadcrumbContext.js";
import { cn } from "../../../lib/cn.js";

/**
 * Route-aware breadcrumbs. A deep route may publish a dynamic trail via the
 * breadcrumb context (e.g. order details resolving its order number); otherwise
 * they derive from the typed navigation metadata. Group/ancestor segments are
 * plain labels unless they carry an `href` (then they link); the current page is
 * marked `aria-current` and is never a link. On very narrow screens only the
 * current page shows; the full trail appears from `sm` upward.
 */
export function Breadcrumbs({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const override = useBreadcrumbOverride();
  const crumbs: readonly BreadcrumbItem[] =
    override ??
    breadcrumbsFor(pathname).map((c) => ({
      label: c.label,
      current: c.current,
    }));
  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)}>
      <ol className="flex items-center gap-1.5 text-sm">
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <li
              key={`${crumb.label}-${i}`}
              className={cn(
                "flex items-center gap-1.5",
                // Ancestor crumbs are hidden on the smallest screens.
                !isLast && "hidden sm:flex",
              )}
            >
              {i > 0 ? (
                <ChevronRight
                  className="size-4 shrink-0 text-fg-subtle"
                  aria-hidden="true"
                />
              ) : null}
              {crumb.href && !crumb.current ? (
                <Link
                  to={crumb.href}
                  className="truncate rounded-sm text-fg-muted underline-offset-2 hover:text-fg hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span
                  aria-current={crumb.current ? "page" : undefined}
                  className={cn(
                    "truncate",
                    crumb.current ? "font-medium text-fg" : "text-fg-muted",
                  )}
                >
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
