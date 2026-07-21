/**
 * The single UI presentation-mapping layer for domain status/classification
 * metadata. Domain metadata stays authoritative for **text** (labels,
 * descriptions); this layer is authoritative for **tokens and icons**.
 *
 * - `TONE_PRESENTATION` maps the domain's constrained `SemanticTone` vocabulary
 *   to semantic Tailwind utility classes — never raw colors. It is an exhaustive
 *   `Record<SemanticTone, …>`, so adding a tone to the domain fails to compile
 *   until a presentation is supplied here.
 * - `STATUS_ICON` gives specific status values a required non-color cue.
 * - `INDICATOR_ICON` maps the domain classification `indicator` keys to icons.
 *
 * Icons live only in this UI layer (lucide-react); the domain never imports them.
 */
import {
  Ban,
  Check,
  CircleHelp,
  CircleX,
  Clock,
  Droplet,
  FlaskConical,
  Flag,
  Minus,
  Pause,
  PowerOff,
  RotateCcw,
  ShieldAlert,
  Thermometer,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { SEMANTIC_TONES, type SemanticTone } from "../../domain/definitions.js";

export interface TonePresentation {
  /** Badge surface + text classes (semantic utilities only). */
  readonly badge: string;
  /** Leading-dot color class. */
  readonly dot: string;
}

export const TONE_PRESENTATION: Record<SemanticTone, TonePresentation> = {
  neutral: { badge: "bg-surface-sunken text-fg-muted", dot: "bg-fg-subtle" },
  info: { badge: "bg-info-subtle text-info", dot: "bg-info" },
  brand: { badge: "bg-brand-subtle text-brand-text", dot: "bg-brand" },
  success: { badge: "bg-success-subtle text-success", dot: "bg-success" },
  warning: { badge: "bg-warning-subtle text-warning", dot: "bg-warning" },
  danger: { badge: "bg-danger-subtle text-danger", dot: "bg-danger" },
  critical: {
    badge: "bg-result-critical-subtle text-result-critical",
    dot: "bg-result-critical",
  },
};

// Runtime guard: presentation covers every domain tone (belt-and-suspenders
// alongside the compile-time Record exhaustiveness).
for (const tone of SEMANTIC_TONES) {
  if (!(tone in TONE_PRESENTATION)) {
    throw new Error(`Missing tone presentation for "${tone}"`);
  }
}

/**
 * Status values that must carry a non-color icon cue (critical/failed/rejected/
 * offline/quarantined, plus a few coherent extras). Keyed by machine value.
 */
export const STATUS_ICON: Readonly<Record<string, LucideIcon>> = {
  rejected: Ban,
  failed: CircleX,
  offline: PowerOff,
  quarantined: ShieldAlert,
  blocked: Ban,
  expired: CircleX,
  "out-of-stock": CircleX,
  maintenance: Wrench,
};

/** Classification `indicator` keys → icons (priority / integrity / exception). */
export const INDICATOR_ICON: Readonly<Record<string, LucideIcon>> = {
  clock: Clock,
  alert: TriangleAlert,
  check: Check,
  droplet: Droplet,
  beaker: FlaskConical,
  thermometer: Thermometer,
  question: CircleHelp,
  repeat: RotateCcw,
  pause: Pause,
  "shield-alert": ShieldAlert,
  flag: Flag,
  dash: Minus,
};

export type BadgeSize = "sm" | "md";

export const BADGE_SIZE: Record<BadgeSize, string> = {
  sm: "gap-1 px-2 py-0.5 text-[0.6875rem]",
  md: "gap-1.5 px-2.5 py-0.5 text-xs",
};

export const ICON_SIZE: Record<BadgeSize, string> = {
  sm: "size-3",
  md: "size-3.5",
};
