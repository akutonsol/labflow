/**
 * SEMANTIC TOKENS — Tier 2. THE CONTRACT.
 *
 * The interface between the design foundation and the product UI. Components
 * consume ONLY these names (via Tailwind utilities that resolve to CSS custom
 * properties) — never a raw hex, rgb, font, or duration.
 *
 * A Theme (Tier 3) is any object that fills this shape. Because components bind
 * to these names, swapping the theme (or the light/dark scheme) re-skins the
 * entire product with zero component edits.
 *
 * These colors communicate demonstration UI states only. Names such as
 * `resultCritical` describe a visual status treatment in a template — they are
 * not medical assertions, clinical guidance, or diagnostic classifications.
 */

export interface SemanticColorTokens {
  // Surfaces
  canvas: string;
  surface: string;
  surfaceRaised: string;
  surfaceSunken: string;
  surfaceOverlay: string;

  // Text
  text: string;
  textMuted: string;
  textSubtle: string;
  textInverse: string;
  textOnBrand: string;

  // Borders
  border: string;
  borderStrong: string;
  divider: string;
  ring: string;

  // Brand
  brand: string;
  brandHover: string;
  brandActive: string;
  brandSubtle: string;
  brandText: string;

  // Interaction states
  hover: string;
  selected: string;
  disabled: string;
  focus: string;

  // General statuses
  success: string;
  successSubtle: string;
  warning: string;
  warningSubtle: string;
  danger: string;
  dangerSubtle: string;
  info: string;
  infoSubtle: string;

  // Laboratory statuses (demonstration UI states only)
  statusPending: string;
  statusPendingSubtle: string;
  statusInProgress: string;
  statusInProgressSubtle: string;
  statusCompleted: string;
  statusCompletedSubtle: string;
  statusRejected: string;
  statusRejectedSubtle: string;
  resultNormal: string;
  resultNormalSubtle: string;
  resultAbnormal: string;
  resultAbnormalSubtle: string;
  resultCritical: string;
  resultCriticalSubtle: string;
}

export interface SemanticRadiusTokens {
  control: string;
  card: string;
  panel: string;
  pill: string;
}

export interface SemanticFontTokens {
  /** Body / UI text family. */
  sans: string;
  /** Tabular numerics — laboratory values, metric readouts. */
  numeric: string;
}

export interface SemanticShadowTokens {
  sm: string;
  md: string;
  lg: string;
}

export interface SemanticMotionTokens {
  durationFast: string;
  durationBase: string;
  durationSlow: string;
  easeStandard: string;
  easeEmphasized: string;
}

/** One rendered mode (light or dark) of a theme. */
export interface SemanticScheme {
  color: SemanticColorTokens;
}

/**
 * A complete theme. Non-color tokens (radius/font/shadow/motion) are
 * mode-independent; color is provided per scheme. `dark` is required for
 * LabFlow — the product ships full light + dark support.
 */
export interface Theme {
  /** kebab-case id — becomes the `[data-theme="…"]` selector. */
  name: string;
  radius: SemanticRadiusTokens;
  font: SemanticFontTokens;
  shadow: SemanticShadowTokens;
  motion: SemanticMotionTokens;
  light: SemanticScheme;
  dark: SemanticScheme;
}

/**
 * Flat map of every semantic CSS custom property LabFlow emits → its path in a
 * theme object. The CSS build step and the Tailwind mapping both derive from
 * this single source, so the token surface can never drift between "what the
 * theme fills" and "what components may use". Emitted vars are prefixed `--lf-`.
 *
 * Any `color.*` path is emitted per-scheme (light/dark); everything else is
 * mode-invariant. A path that fails to resolve to a string throws at build time
 * (see build/css.ts), which is what guarantees contract completeness.
 */
export const CSS_VAR = {
  // ---- color: surfaces
  "lf-canvas": "color.canvas",
  "lf-surface": "color.surface",
  "lf-surface-raised": "color.surfaceRaised",
  "lf-surface-sunken": "color.surfaceSunken",
  "lf-surface-overlay": "color.surfaceOverlay",
  // ---- color: text
  "lf-text": "color.text",
  "lf-text-muted": "color.textMuted",
  "lf-text-subtle": "color.textSubtle",
  "lf-text-inverse": "color.textInverse",
  "lf-text-on-brand": "color.textOnBrand",
  // ---- color: borders
  "lf-border": "color.border",
  "lf-border-strong": "color.borderStrong",
  "lf-divider": "color.divider",
  "lf-ring": "color.ring",
  // ---- color: brand
  "lf-brand": "color.brand",
  "lf-brand-hover": "color.brandHover",
  "lf-brand-active": "color.brandActive",
  "lf-brand-subtle": "color.brandSubtle",
  "lf-brand-text": "color.brandText",
  // ---- color: interaction
  "lf-hover": "color.hover",
  "lf-selected": "color.selected",
  "lf-disabled": "color.disabled",
  "lf-focus": "color.focus",
  // ---- color: general statuses
  "lf-success": "color.success",
  "lf-success-subtle": "color.successSubtle",
  "lf-warning": "color.warning",
  "lf-warning-subtle": "color.warningSubtle",
  "lf-danger": "color.danger",
  "lf-danger-subtle": "color.dangerSubtle",
  "lf-info": "color.info",
  "lf-info-subtle": "color.infoSubtle",
  // ---- color: laboratory statuses
  "lf-status-pending": "color.statusPending",
  "lf-status-pending-subtle": "color.statusPendingSubtle",
  "lf-status-in-progress": "color.statusInProgress",
  "lf-status-in-progress-subtle": "color.statusInProgressSubtle",
  "lf-status-completed": "color.statusCompleted",
  "lf-status-completed-subtle": "color.statusCompletedSubtle",
  "lf-status-rejected": "color.statusRejected",
  "lf-status-rejected-subtle": "color.statusRejectedSubtle",
  "lf-result-normal": "color.resultNormal",
  "lf-result-normal-subtle": "color.resultNormalSubtle",
  "lf-result-abnormal": "color.resultAbnormal",
  "lf-result-abnormal-subtle": "color.resultAbnormalSubtle",
  "lf-result-critical": "color.resultCritical",
  "lf-result-critical-subtle": "color.resultCriticalSubtle",
  // ---- radius
  "lf-radius-control": "radius.control",
  "lf-radius-card": "radius.card",
  "lf-radius-panel": "radius.panel",
  "lf-radius-pill": "radius.pill",
  // ---- font
  "lf-font-sans": "font.sans",
  "lf-font-numeric": "font.numeric",
  // ---- shadow
  "lf-shadow-sm": "shadow.sm",
  "lf-shadow-md": "shadow.md",
  "lf-shadow-lg": "shadow.lg",
  // ---- motion
  "lf-duration-fast": "motion.durationFast",
  "lf-duration-base": "motion.durationBase",
  "lf-duration-slow": "motion.durationSlow",
  "lf-ease-standard": "motion.easeStandard",
  "lf-ease-emphasized": "motion.easeEmphasized",
} as const;

export type CssVarName = keyof typeof CSS_VAR;
