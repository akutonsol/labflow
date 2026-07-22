import { useContext, useEffect } from "react";
import {
  BreadcrumbOverrideContext,
  BreadcrumbSetContext,
  type BreadcrumbItem,
} from "./breadcrumbContext.js";

/** Read the current dynamic override (null when a static route owns crumbs). */
export function useBreadcrumbOverride(): readonly BreadcrumbItem[] | null {
  return useContext(BreadcrumbOverrideContext);
}

/**
 * Publish a dynamic breadcrumb trail for the lifetime of the calling component.
 * Clears on unmount so the next route falls back to its static breadcrumbs.
 * Pass `null` to explicitly clear (e.g. while still resolving).
 */
export function useSetBreadcrumbs(
  items: readonly BreadcrumbItem[] | null,
): void {
  const set = useContext(BreadcrumbSetContext);
  const key = items ? JSON.stringify(items) : null;
  useEffect(() => {
    set?.(items);
    return () => set?.(null);
    // `set` is stable; `key` captures content changes. Depending on `items`
    // directly would re-run every render (new array identity).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, key]);
}
