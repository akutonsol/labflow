import * as React from "react";
import {
  BreadcrumbOverrideContext,
  BreadcrumbSetContext,
  type BreadcrumbItem,
} from "./breadcrumbContext.js";

/**
 * Narrow route-context provider for **dynamic** breadcrumbs. A deep route (e.g.
 * order details) can publish a resolved trail — including the fetched order
 * number — that the shell header's `Breadcrumbs` reads. Static routes ignore it
 * and fall back to the typed navigation metadata (single source of truth).
 */
export function BreadcrumbProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [override, setOverride] = React.useState<
    readonly BreadcrumbItem[] | null
  >(null);
  // `setOverride` from useState is stable across renders.
  return (
    <BreadcrumbSetContext.Provider value={setOverride}>
      <BreadcrumbOverrideContext.Provider value={override}>
        {children}
      </BreadcrumbOverrideContext.Provider>
    </BreadcrumbSetContext.Provider>
  );
}
