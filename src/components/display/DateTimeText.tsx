import { cn } from "../../lib/cn.js";
import {
  DEFAULT_TIME_ZONE,
  formatByMode,
  type DateTimeMode,
} from "./dateTimeFormat.js";

export interface DateTimeTextProps {
  /** ISO date or date-time string. */
  value: string;
  /** What to show. Defaults to `datetime`. */
  mode?: DateTimeMode;
  /** Display timezone. Defaults to `America/Chicago`. */
  timeZone?: string;
  size?: "sm" | "md";
  /** Text shown when the input can't be parsed. */
  fallback?: string;
  className?: string;
}

const sizes = { sm: "text-xs", md: "text-sm" } as const;

/**
 * Renders a formatted timestamp as a semantic `<time>` element carrying the
 * original ISO value in `dateTime` (machine-readable, accessible). Formatting is
 * deterministic and timezone-explicit. Invalid input renders a safe fallback and
 * no `<time>` element (so `<time>` never holds an invalid value).
 *
 * Relative-to-now display is intentionally deferred: it adds complexity and,
 * done well, must anchor to DEMO_NOW rather than the wall clock. Compose the
 * pure `src/demo/clock.ts` helpers if needed later.
 */
export function DateTimeText({
  value,
  mode = "datetime",
  timeZone = DEFAULT_TIME_ZONE,
  size = "md",
  fallback = "—",
  className,
}: DateTimeTextProps) {
  const formatted = formatByMode(value, mode, timeZone);
  if (formatted === null) {
    return (
      <span className={cn(sizes[size], "text-fg-subtle", className)}>
        {fallback}
      </span>
    );
  }
  return (
    <time dateTime={value} className={cn(sizes[size], "text-fg", className)}>
      {formatted}
    </time>
  );
}
