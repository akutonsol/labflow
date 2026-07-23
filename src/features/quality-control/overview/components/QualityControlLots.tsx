import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import type { QcLotContext } from "../model/types.js";

export interface QualityControlLotsProps {
  lots: readonly QcLotContext[];
}

/**
 * Restrained control-lot context (stored fields only). Shows the stored lot
 * status and the stored expiration **date** — it never derives expired-ness from
 * the wall clock, days remaining, suitability, activation readiness, or
 * replacement urgency. The full Control-Lot screen is out of scope for this phase.
 */
export function QualityControlLots({ lots }: QualityControlLotsProps) {
  if (lots.length === 0) return null;
  return (
    <section
      aria-label="Control lots represented"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6"
    >
      <h2 className="text-sm font-semibold text-fg">
        Control lots represented
      </h2>
      <ul className="flex flex-col gap-2">
        {lots.map((lot) => (
          <li
            key={lot.lotId}
            className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface-raised p-3"
          >
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-medium text-fg">
                {lot.lotNumber}
              </span>
              <span className="text-xs text-fg-subtle">{lot.lotName}</span>
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-subtle">
              <span>{lot.testCount} tests</span>
              <span>
                {lot.runCount} QC {lot.runCount === 1 ? "run" : "runs"}
              </span>
              <span>
                Expires{" "}
                <DateTimeText value={lot.expiresAt} mode="date" size="sm" />
              </span>
              <WorkflowStatusBadge workflow="inventory" status={lot.status} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
