import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import type { InventoryItemRow } from "../model/types.js";

export interface InventoryItemLotsProps {
  item: InventoryItemRow;
}

/**
 * The Reagent lots tab: every stored reagent lot for the selected item, ordered by
 * canonical stored status → stored expiry date → id. Stored fields only — the lot's
 * status is shown verbatim (a stored `expired`/`quarantined` shown as-is), the
 * quantity uses the item's stored unit, and the received/opened/expiration dates are
 * stored values shown as dates (never an expired/expiring urgency conclusion). Lot
 * ids are **not** links (the lot-detail route is not built yet); cards are not
 * clickable. There are **no** activate/quarantine/release/receive/consume/transfer/
 * discard/adjust/print/scan controls.
 */
export function InventoryItemLots({ item }: InventoryItemLotsProps) {
  if (item.lots.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No reagent lots"
          description="No reagent lots are included for this fictional inventory item."
        />
      </div>
    );

  return (
    <section
      aria-label="Reagent lots"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6"
    >
      <h3 className="text-sm font-semibold text-fg">
        Reagent lots
        <span className="ml-2 rounded-pill bg-surface-sunken px-1.5 font-numeric tabular-nums text-xs text-fg-muted">
          {item.lots.length}
        </span>
      </h3>
      <ul className="flex flex-col gap-3">
        {item.lots.map((lot) => (
          <li
            key={lot.lotId}
            className="flex flex-col gap-2 rounded-control border border-border bg-surface-raised p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-medium text-fg">
                  {lot.lotNumber}
                </span>
                <EntityIdentifier value={lot.lotId} size="sm" />
              </span>
              <WorkflowStatusBadge workflow="inventory" status={lot.status} />
            </div>

            <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Manufacturer
                </dt>
                <dd className="text-fg">{lot.manufacturer}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Quantity remaining
                </dt>
                <dd className="font-numeric tabular-nums text-fg">
                  {lot.quantityRemaining}
                  <span className="text-fg-subtle"> {lot.unit}</span>
                </dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Received
                </dt>
                <dd className="text-fg">
                  <DateTimeText value={lot.receivedAt} mode="date" size="sm" />
                </dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Opened
                </dt>
                <dd className="text-fg">
                  {lot.openedAt ? (
                    <DateTimeText value={lot.openedAt} mode="date" size="sm" />
                  ) : (
                    <span className="text-fg-subtle">Not recorded</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Expiration (stored)
                </dt>
                <dd className="text-fg">
                  <DateTimeText value={lot.expiresAt} mode="date" size="sm" />
                </dd>
              </div>
            </dl>

            {lot.quarantinedReason ? (
              <p className="text-xs text-fg-muted">
                Quarantine note: {lot.quarantinedReason}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
