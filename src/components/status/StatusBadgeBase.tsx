import type { LucideIcon } from "lucide-react";
import type { SemanticTone } from "../../domain/definitions.js";
import { cn } from "../../lib/cn.js";
import {
  BADGE_SIZE,
  ICON_SIZE,
  TONE_PRESENTATION,
  type BadgeSize,
} from "./presentation.js";

export interface StatusBadgeBaseProps {
  readonly tone: SemanticTone;
  /** Visible label — this is the badge's accessible name. */
  readonly label: string;
  /** Optional non-color icon cue (rendered aria-hidden). */
  readonly icon?: LucideIcon;
  /** Optional short flag glyph, e.g. "L" / "H" (rendered aria-hidden). */
  readonly flag?: string;
  /** Show a leading tone dot when there is no icon/flag. */
  readonly showDot?: boolean;
  readonly size?: BadgeSize;
  /** Extra screen-reader-only context (e.g. the domain description). */
  readonly srDescription?: string;
  readonly className?: string;
}

/**
 * Shared, non-interactive badge renderer. All five domain badges compose this so
 * the tone→token mapping and markup exist in exactly one place. It is a plain
 * `<span>` (no role, not focusable) — a status label is not an interaction.
 */
export function StatusBadgeBase({
  tone,
  label,
  icon: Icon,
  flag,
  showDot = false,
  size = "md",
  srDescription,
  className,
}: StatusBadgeBaseProps) {
  const presentation = TONE_PRESENTATION[tone];
  const showLeadingDot = showDot && !Icon && !flag;
  return (
    <span
      className={cn(
        // `relative` keeps the sr-only description positioned within the badge
        // (it is position:absolute) so it can't escape a scrolled table region.
        "relative inline-flex items-center rounded-pill font-medium whitespace-nowrap",
        BADGE_SIZE[size],
        presentation.badge,
        className,
      )}
    >
      {Icon ? (
        <Icon className={cn(ICON_SIZE[size], "shrink-0")} aria-hidden="true" />
      ) : null}
      {flag ? (
        <span aria-hidden="true" className="font-semibold tabular-nums">
          {flag}
        </span>
      ) : null}
      {showLeadingDot ? (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", presentation.dot)}
        />
      ) : null}
      <span>{label}</span>
      {srDescription ? <span className="sr-only">{srDescription}</span> : null}
    </span>
  );
}
