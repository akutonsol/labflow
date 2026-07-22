import * as React from "react";
import { ErrorState } from "../../../components/data/index.js";

/**
 * Dashboard data-access boundary.
 *
 * The dashboard model is built **once** at the page/adapter boundary and passed
 * to children as narrow view-model props, so no child component imports the
 * repositories or `DEMO_DATASET`, recomputes a KPI, or reaches the demo data. A
 * buyer swaps the data source by changing what the page builds (see
 * `demoAdapter.ts`); children are unaffected because they only ever see props.
 *
 * This boundary also guards construction: a failure is caught here and shown as
 * a restrained, safe error state — **never** a stack trace — so a data problem
 * never blanks the shell.
 */
export class DashboardErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-card border border-border bg-surface">
          <ErrorState
            title="Dashboard data is unavailable"
            description="The operations overview could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}
