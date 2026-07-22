import { ChevronRight } from "lucide-react";
import { Badge } from "../../../../components/ui/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import type { CatalogPanelRow } from "../model/types.js";

export interface TestPanelItemProps {
  panel: CatalogPanelRow;
}

/**
 * One panel, as a native `<details>/<summary>` disclosure (keyboard-accessible
 * with no custom accordion). Expanding reveals the member tests (code, name,
 * department). Local UI state only — no URL, no add-to-order, no editing.
 */
export function TestPanelItem({ panel }: TestPanelItemProps) {
  return (
    <details className="group rounded-card border border-border bg-surface [&_svg.chev]:open:rotate-90">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex items-center gap-2">
            <EntityIdentifier value={panel.code} size="sm" />
            <span className="truncate font-medium text-fg">{panel.name}</span>
          </span>
          <span className="text-xs text-fg-subtle">
            {panel.memberCount} {panel.memberCount === 1 ? "test" : "tests"} ·{" "}
            {panel.departmentSummary}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <Badge tone={panel.active ? "success" : "warning"} withDot>
            {panel.active ? "Active" : "Inactive"}
          </Badge>
          <ChevronRight
            className="chev size-4 text-fg-subtle transition-transform"
            aria-hidden="true"
          />
        </span>
      </summary>
      <div className="border-t border-divider px-4 py-3">
        {panel.members.length === 0 ? (
          <p className="text-sm text-fg-subtle">
            This panel has no member tests.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {panel.members.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm"
              >
                <EntityIdentifier value={member.code} size="sm" />
                <span className="text-fg">{member.name}</span>
                <span className="text-xs text-fg-subtle">
                  {member.departmentName}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
