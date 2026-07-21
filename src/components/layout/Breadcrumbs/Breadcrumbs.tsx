import { ChevronRight } from "lucide-react";
import { useLocation } from "react-router-dom";
import { breadcrumbsFor } from "../../../app/navigation/navigation.js";
import { cn } from "../../../lib/cn.js";

/**
 * Route-aware breadcrumbs derived from the typed navigation metadata. Group
 * segments are plain labels (groups are not routes); the current page is marked
 * with aria-current and is never a link. On very narrow screens only the current
 * page shows; the full trail appears from `sm` upward.
 */
export function Breadcrumbs({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const crumbs = breadcrumbsFor(pathname);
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
              <span
                aria-current={crumb.current ? "page" : undefined}
                className={cn(
                  "truncate",
                  crumb.current ? "font-medium text-fg" : "text-fg-muted",
                )}
              >
                {crumb.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
