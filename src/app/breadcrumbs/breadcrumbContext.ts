import { createContext } from "react";

/** A breadcrumb crumb. `href` makes it a link; `current` marks the page. */
export interface BreadcrumbItem {
  label: string;
  href?: string;
  current?: boolean;
}

export type BreadcrumbSetter = (
  items: readonly BreadcrumbItem[] | null,
) => void;

// Two contexts so a component that only *sets* breadcrumbs does not subscribe to
// (and re-render on) override changes — the setter is stable, which prevents a
// set → re-render → set feedback loop.
export const BreadcrumbOverrideContext = createContext<
  readonly BreadcrumbItem[] | null
>(null);
export const BreadcrumbSetContext = createContext<BreadcrumbSetter | null>(
  null,
);
