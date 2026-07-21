import {
  WORKFLOWS,
  type WorkflowStatusMeta,
  type OrderStatus,
  type SpecimenStatus,
  type WorkItemStatus,
  type ResultStatus,
  type QualityControlStatus,
  type EquipmentStatus,
  type InventoryStatus,
} from "../../domain/definitions.js";
import { StatusBadgeBase } from "./StatusBadgeBase.js";
import { STATUS_ICON, type BadgeSize } from "./presentation.js";

/**
 * Discriminated props so TypeScript constrains `status` to the chosen
 * `workflow`'s valid values, e.g. `<WorkflowStatusBadge workflow="specimen"
 * status="accessioned" />`.
 */
type WorkflowStatusSelection =
  | { workflow: "order"; status: OrderStatus }
  | { workflow: "specimen"; status: SpecimenStatus }
  | { workflow: "workItem"; status: WorkItemStatus }
  | { workflow: "result"; status: ResultStatus }
  | { workflow: "qualityControl"; status: QualityControlStatus }
  | { workflow: "equipment"; status: EquipmentStatus }
  | { workflow: "inventory"; status: InventoryStatus };

export type WorkflowStatusBadgeProps = WorkflowStatusSelection & {
  size?: BadgeSize;
  /** Show a leading tone dot for statuses that don't already require an icon. */
  showIndicator?: boolean;
  className?: string;
};

/**
 * Renders any of the seven workflow statuses with a consistent visual language.
 * Labels/descriptions/tones come from the Phase 1A domain metadata (never a
 * hand-written registry); tokens and icons come from the presentation layer.
 * Rejected/failed/offline/quarantined always show a non-color icon cue.
 */
export function WorkflowStatusBadge({
  workflow,
  status,
  size = "md",
  showIndicator = true,
  className,
}: WorkflowStatusBadgeProps) {
  const metadata = WORKFLOWS[workflow].metadata as Record<
    string,
    WorkflowStatusMeta<string>
  >;
  const meta = metadata[status]!;
  const icon = STATUS_ICON[status];
  return (
    <StatusBadgeBase
      tone={meta.tone}
      label={meta.label}
      icon={icon}
      showDot={showIndicator}
      size={size}
      srDescription={meta.description}
      className={className}
    />
  );
}
