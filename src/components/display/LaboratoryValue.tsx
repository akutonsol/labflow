import type {
  ResultValue,
  ResultInterpretation,
} from "../../domain/definitions.js";
import { ResultInterpretationBadge } from "../status/index.js";
import { cn } from "../../lib/cn.js";

export interface LaboratoryValueProps {
  /** The stored result value (numeric | textual | qualitative). */
  value: ResultValue;
  /** Optional unit for numeric values (falls back to the value's own unit). */
  unit?: string;
  /** Optional stored interpretation — composed as a badge, never derived here. */
  interpretation?: ResultInterpretation;
  size?: "sm" | "md";
  className?: string;
}

const numberSize = { sm: "text-sm", md: "text-base" } as const;

/**
 * Renders a stored result value consistently. It never calculates or infers
 * anything: numeric values print exactly as stored (tabular numerals, no silent
 * rounding), the unit stays visually attached, textual values wrap safely, and a
 * supplied `interpretation` is composed via `ResultInterpretationBadge` rather
 * than re-implemented. Meaning never relies on color alone.
 */
export function LaboratoryValue({
  value,
  unit,
  interpretation,
  size = "md",
  className,
}: LaboratoryValueProps) {
  const badge = interpretation ? (
    <ResultInterpretationBadge interpretation={interpretation} size="sm" />
  ) : null;

  if (value.kind === "textual") {
    return (
      <div className={cn("flex flex-col gap-1.5", className)}>
        {badge}
        <p className="max-w-prose text-sm break-words whitespace-pre-wrap text-fg">
          {value.value}
        </p>
      </div>
    );
  }

  const displayUnit =
    value.kind === "numeric" ? (unit ?? value.unit) : undefined;

  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-1",
        className,
      )}
    >
      <span className="inline-flex items-baseline gap-1">
        <span
          className={cn(
            "font-numeric font-semibold tabular-nums text-fg",
            numberSize[size],
          )}
        >
          {String(value.value)}
        </span>
        {displayUnit ? (
          <span className="text-xs font-medium text-fg-subtle">
            {displayUnit}
          </span>
        ) : null}
      </span>
      {badge}
    </span>
  );
}
