import {
  OPERATIONAL_EXCEPTION_METADATA,
  type OperationalException,
} from "../../domain/definitions.js";
import { StatusBadgeBase } from "./StatusBadgeBase.js";
import { INDICATOR_ICON, type BadgeSize } from "./presentation.js";

export interface OperationalExceptionBadgeProps {
  /** When `null`/`undefined`, the component renders nothing (null-safe). */
  exception: OperationalException | null | undefined;
  size?: BadgeSize;
  className?: string;
}

/**
 * Operational exception on a work item. Renders nothing when there is no
 * exception (the common case), so callers can pass `workItem.operationalException`
 * directly. Purely presentational — no acknowledge/resolve behavior.
 */
export function OperationalExceptionBadge({
  exception,
  size = "md",
  className,
}: OperationalExceptionBadgeProps) {
  if (!exception) return null;
  const meta = OPERATIONAL_EXCEPTION_METADATA[exception];
  return (
    <StatusBadgeBase
      tone={meta.tone}
      label={meta.label}
      icon={INDICATOR_ICON[meta.indicator]}
      size={size}
      srDescription={meta.description}
      className={className}
    />
  );
}
