import { Link } from "react-router-dom";
import { EmptyState } from "../../../components/data/index.js";
import { WorkflowStatusBadge } from "../../../components/status/index.js";
import { DateTimeText } from "../../../components/display/index.js";
import { AttentionPanel } from "./AttentionPanel.js";
import type { AttentionList, EquipmentAttentionRow } from "../model/types.js";

const LINK_CLASS =
  "rounded-sm text-xs font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface EquipmentAttentionProps {
  list: AttentionList<EquipmentAttentionRow>;
}

/**
 * Instruments needing attention (offline / warning / maintenance), in the
 * model's severity order. Presentation only — no live monitoring, no repair
 * actions. Includes an empty state even though the current demo has three.
 */
export function EquipmentAttention({ list }: EquipmentAttentionProps) {
  return (
    <AttentionPanel
      title="Equipment attention"
      context={`${list.items.length} instrument${list.items.length === 1 ? "" : "s"}`}
      actions={
        <Link to="/equipment" className={LINK_CLASS}>
          View all
        </Link>
      }
    >
      {list.items.length === 0 ? (
        <EmptyState
          title={list.emptyLabel}
          description="No instruments need attention right now."
          variant="compact"
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {list.items.map((item) => (
            <li
              key={item.equipmentId}
              className="flex flex-col gap-1.5 border-b border-divider pb-3 last:border-0 last:pb-0"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm font-medium text-fg">
                    {item.name}
                  </span>
                  <span className="text-xs text-fg-subtle">
                    {item.model}
                    {item.departmentName ? ` · ${item.departmentName}` : ""}
                  </span>
                </div>
                <WorkflowStatusBadge
                  workflow="equipment"
                  status={item.status}
                  size="sm"
                />
              </div>
              <p className="text-xs text-fg-muted">{item.reason}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-fg-subtle">
                {item.lastCommunicationAt ? (
                  <span className="flex items-center gap-1">
                    Last signal
                    <DateTimeText
                      value={item.lastCommunicationAt}
                      mode="datetime"
                      size="sm"
                      className="text-fg-muted"
                    />
                  </span>
                ) : null}
                {item.nextMaintenanceAt ? (
                  <span className="flex items-center gap-1">
                    Next service
                    <DateTimeText
                      value={item.nextMaintenanceAt}
                      mode="date"
                      size="sm"
                      className="text-fg-muted"
                    />
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </AttentionPanel>
  );
}
