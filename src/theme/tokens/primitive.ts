/**
 * PRIMITIVE TOKENS — Tier 1.
 *
 * Brand-independent raw scales. They carry no meaning ("what is this for?"),
 * only value ("how big / how fast / how round"). Themes reference these when
 * filling the semantic contract (Tier 2). Nothing in a component or preview
 * imports these directly — components consume the semantic layer only.
 *
 * No colors live here on purpose: color is 100% a per-theme (Tier 3) concern.
 */

/** Spacing scale (rem). Deliberately compact — a data-dense admin surface. */
export const space = {
  0: "0",
  px: "1px",
  0.5: "0.125rem", // 2
  1: "0.25rem", // 4
  2: "0.5rem", // 8
  3: "0.75rem", // 12
  4: "1rem", // 16
  5: "1.25rem", // 20
  6: "1.5rem", // 24
  8: "2rem", // 32
  10: "2.5rem", // 40
  12: "3rem", // 48
  16: "4rem", // 64
} as const;

/** Corner radii. Moderately compact — clinical, not consumer-round. */
export const radius = {
  none: "0",
  sm: "0.25rem", // 4
  md: "0.375rem", // 6
  lg: "0.5rem", // 8
  xl: "0.75rem", // 12
  "2xl": "1rem", // 16
  full: "9999px",
} as const;

/** Type scale (rem). Ratios are brand-agnostic; families are set per theme. */
export const fontSize = {
  xs: "0.75rem",
  sm: "0.875rem",
  base: "1rem",
  lg: "1.125rem",
  xl: "1.25rem",
  "2xl": "1.5rem",
  "3xl": "1.875rem",
  "4xl": "2.25rem",
} as const;

export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
} as const;

export const lineHeight = {
  none: "1",
  tight: "1.2",
  snug: "1.35",
  normal: "1.5",
  relaxed: "1.65",
} as const;

/** Elevation ramps are expressed per-theme; these are the raw motion timings. */
export const duration = {
  fast: "120ms",
  base: "200ms",
  slow: "320ms",
} as const;

export const easing = {
  /** Restrained, precise — the clinical default (no overshoot). */
  standard: "cubic-bezier(0.4, 0, 0.2, 1)",
  /** Decisive entrance/exit emphasis — still no overshoot. */
  emphasized: "cubic-bezier(0.2, 0, 0, 1)",
} as const;

export const zIndex = {
  base: "0",
  dropdown: "1000",
  sticky: "1100",
  overlay: "1200",
  modal: "1300",
  toast: "1400",
} as const;

/** Responsive breakpoints (Tailwind-standard values, brand-agnostic). */
export const breakpoint = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const;

export const primitive = {
  space,
  radius,
  fontSize,
  fontWeight,
  lineHeight,
  duration,
  easing,
  zIndex,
  breakpoint,
} as const;
