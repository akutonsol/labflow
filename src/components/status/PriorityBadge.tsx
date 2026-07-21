import {
  ORDER_PRIORITY_METADATA,
  type OrderPriority,
} from "../../domain/definitions.js";
import { StatusBadgeBase } from "./StatusBadgeBase.js";
import { INDICATOR_ICON, type BadgeSize } from "./presentation.js";

export interface PriorityBadgeProps {
  priority: OrderPriority;
  size?: BadgeSize;
  showIndicator?: boolean;
  className?: string;
}

/**
 * Order priority. Routine stays visually quiet (neutral, no icon); Urgent uses
 * warning emphasis with a clock; STAT uses strong danger emphasis with an alert
 * icon so it is never mistaken for Urgent — and never color-only.
 */
export function PriorityBadge({
  priority,
  size = "md",
  showIndicator = true,
  className,
}: PriorityBadgeProps) {
  const meta = ORDER_PRIORITY_METADATA[priority];
  const icon =
    meta.indicator === "none" ? undefined : INDICATOR_ICON[meta.indicator];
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
