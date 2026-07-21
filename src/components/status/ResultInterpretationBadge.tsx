import {
  ArrowDown,
  ArrowUp,
  CircleHelp,
  Minus,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import {
  RESULT_INTERPRETATION_METADATA,
  type ResultInterpretation,
} from "../../domain/definitions.js";
import { StatusBadgeBase } from "./StatusBadgeBase.js";
import { type BadgeSize } from "./presentation.js";

export interface ResultInterpretationBadgeProps {
  interpretation: ResultInterpretation;
  size?: BadgeSize;
  className?: string;
}

const ICON: Partial<Record<ResultInterpretation, LucideIcon>> = {
  "abnormal-low": ArrowDown,
  "abnormal-high": ArrowUp,
  "critical-low": TriangleAlert,
  "critical-high": TriangleAlert,
  indeterminate: CircleHelp,
  "not-applicable": Minus,
};

const FLAG: Partial<Record<ResultInterpretation, string>> = {
  "abnormal-low": "L",
  "abnormal-high": "H",
};

/**
 * Result interpretation, displayed **exactly as stored** — never derived from a
 * value or reference range. Low/High show an L/H flag with a directional arrow;
 * critical low/high use the dedicated `critical` tone, explicit "Critical low/
 * high" text, and a strong alert icon. Meaning is always in the visible label.
 */
export function ResultInterpretationBadge({
  interpretation,
  size = "md",
  className,
}: ResultInterpretationBadgeProps) {
  const meta = RESULT_INTERPRETATION_METADATA[interpretation];
  return (
    <StatusBadgeBase
      tone={meta.tone}
      label={meta.label}
      icon={ICON[interpretation]}
      flag={FLAG[interpretation]}
      size={size}
      srDescription={meta.description}
      className={className}
    />
  );
}
