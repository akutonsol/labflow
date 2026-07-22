import { Badge } from "../../../../components/ui/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import type { SpecimenAliquotRow } from "../model/types.js";

export interface SpecimenAliquotsProps {
  aliquots: readonly SpecimenAliquotRow[];
}

/**
 * Aliquots tab — stored aliquots only. No label preview, barcode image, print
 * action, storage mutation, or aliquot-generation control. When none exist, a
 * polished empty state states plainly that none are included for this fictional
 * specimen (no "Create aliquot" action).
 */
export function SpecimenAliquots({ aliquots }: SpecimenAliquotsProps) {
  if (aliquots.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No aliquots"
          description="No aliquots are included for this fictional specimen."
        />
      </div>
    );

  return (
    <ul className="flex flex-col gap-3">
      {aliquots.map((a) => (
        <li
          key={a.aliquotId}
          className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-medium text-fg">{a.label}</span>
              <EntityIdentifier value={a.aliquotId} size="sm" />
            </div>
            <Badge tone="neutral">{a.status}</Badge>
          </div>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                Department
              </dt>
              <dd className="text-fg">{a.departmentName}</dd>
            </div>
            {a.createdAt ? (
              <div className="flex items-center gap-2">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Created
                </dt>
                <dd>
                  <DateTimeText value={a.createdAt} mode="datetime" size="sm" />
                </dd>
              </div>
            ) : null}
            {a.storageLocation ? (
              <div className="flex items-center gap-2">
                <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                  Storage
                </dt>
                <dd className="text-fg">{a.storageLocation}</dd>
              </div>
            ) : null}
            <div className="flex items-center gap-2">
              <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                Ordered tests
              </dt>
              <dd className="text-fg">{a.orderedTestCount}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}
