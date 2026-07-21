import {
  SPECIMEN_INTEGRITY_METADATA,
  type SpecimenIntegrity,
} from "../../domain/definitions.js";
import { StatusBadgeBase } from "./StatusBadgeBase.js";
import { INDICATOR_ICON, type BadgeSize } from "./presentation.js";

export interface SpecimenIntegrityBadgeProps {
  integrity: SpecimenIntegrity;
  size?: BadgeSize;
  showIndicator?: boolean;
  className?: string;
}

/**
 * Specimen integrity — the fixture's **stored condition only**. `acceptable` is
 * quiet/successful; compromised states stay distinguishable by label + icon.
 * This never infers a rejection disposition or any medical decision.
 */
export function SpecimenIntegrityBadge({
  integrity,
  size = "md",
  showIndicator = true,
  className,
}: SpecimenIntegrityBadgeProps) {
  const meta = SPECIMEN_INTEGRITY_METADATA[integrity];
  const icon = INDICATOR_ICON[meta.indicator];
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
