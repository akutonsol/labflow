/**
 * LABFLOW — Tier-3 theme. An original clinical teal / blue-green identity
 * authored for this template. Restrained and precise: cool near-white canvas in
 * light mode, deep blue-slate (never pure black) in dark mode, quiet-but-visible
 * borders, restrained shadows, moderately compact radii. No neon, no glow, no
 * decorative gradients.
 *
 * Status colors are demonstration UI states only — not medical assertions:
 *   normal   → green        abnormal → amber (distinct from critical)
 *   critical → strong red (reserved)   rejected → red, less dominant than critical
 *   pending  → neutral blue-gray       in-progress → cyan/blue
 *
 * All values are original to LabFlow and were not copied from any other theme.
 */
import { radius, duration, easing } from "../tokens/primitive.js";
import type { Theme } from "../tokens/semantic.js";

export const labflow: Theme = {
  name: "labflow",

  radius: {
    control: radius.md, // 6px — squared, clinical controls
    card: radius.lg, // 8px
    panel: radius.xl, // 12px
    pill: radius.full,
  },

  font: {
    sans: '"Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    numeric:
      '"Inter Variable", "Inter", ui-monospace, "SF Mono", "Cascadia Mono", monospace',
  },

  shadow: {
    // Crisp, low-spread elevation on a cool slate — restrained, not diffuse.
    sm: "0 1px 2px rgba(15, 32, 41, 0.06)",
    md: "0 4px 14px rgba(15, 32, 41, 0.08)",
    lg: "0 12px 30px rgba(15, 32, 41, 0.12)",
  },

  motion: {
    durationFast: duration.fast,
    durationBase: duration.base,
    durationSlow: duration.slow,
    easeStandard: easing.standard,
    easeEmphasized: easing.emphasized,
  },

  // ---- LIGHT (flagship) ----
  light: {
    color: {
      canvas: "#F5F8FA",
      surface: "#FFFFFF",
      surfaceRaised: "#FFFFFF",
      surfaceSunken: "#EDF2F5",
      surfaceOverlay: "#FFFFFF",

      text: "#0F2029",
      textMuted: "#48606D",
      textSubtle: "#5E7480",
      textInverse: "#F5F8FA",
      textOnBrand: "#FFFFFF",

      border: "#DBE4EA",
      borderStrong: "#C2CFD8",
      divider: "#E7EDF1",
      ring: "#0E7490",

      brand: "#0E7490",
      brandHover: "#0B627B",
      brandActive: "#094F63",
      brandSubtle: "#E0F0F3",
      brandText: "#0B6178",

      hover: "#EEF3F6",
      selected: "#E0F0F3",
      disabled: "#8D9AA3",
      focus: "#0E7490",

      success: "#067A54",
      successSubtle: "#E0F2EB",
      warning: "#9A4A08",
      warningSubtle: "#FBEEDC",
      danger: "#C42B2B",
      dangerSubtle: "#FBE6E6",
      info: "#1F6FAA",
      infoSubtle: "#E3F0F8",

      statusPending: "#54636E",
      statusPendingSubtle: "#EBEFF2",
      statusInProgress: "#166B8E",
      statusInProgressSubtle: "#E0EFF6",
      statusCompleted: "#067A54",
      statusCompletedSubtle: "#E0F2EB",
      statusRejected: "#A24842",
      statusRejectedSubtle: "#F7E7E5",
      resultNormal: "#067A54",
      resultNormalSubtle: "#E0F2EB",
      resultAbnormal: "#9A4A08",
      resultAbnormalSubtle: "#FBEEDC",
      resultCritical: "#A5111A",
      resultCriticalSubtle: "#FBE2E3",
    },
  },

  // ---- DARK (fully implemented) ----
  dark: {
    color: {
      canvas: "#0B1720",
      surface: "#12232E",
      surfaceRaised: "#182F3B",
      surfaceSunken: "#0A1219",
      surfaceOverlay: "#1B333F",

      text: "#E9F1F5",
      textMuted: "#9CB0BC",
      textSubtle: "#7C93A0",
      textInverse: "#0B1720",
      textOnBrand: "#04161C",

      border: "#263845",
      borderStrong: "#3A4E5B",
      divider: "#1D2E3A",
      ring: "#3BB4C6",

      brand: "#22A7B9",
      brandHover: "#3BBBCC",
      brandActive: "#188A9A",
      brandSubtle: "#14323B",
      brandText: "#5AC7D6",

      hover: "#1A2E3A",
      selected: "#16323B",
      disabled: "#54677340",
      focus: "#3BB4C6",

      success: "#37B083",
      successSubtle: "#123026",
      warning: "#D4922F",
      warningSubtle: "#33260F",
      danger: "#E76A6A",
      dangerSubtle: "#351A1A",
      info: "#57A6DA",
      infoSubtle: "#122A3A",

      statusPending: "#93A6B2",
      statusPendingSubtle: "#1C2B34",
      statusInProgress: "#48ABD1",
      statusInProgressSubtle: "#122E3A",
      statusCompleted: "#37B083",
      statusCompletedSubtle: "#123026",
      statusRejected: "#D98077",
      statusRejectedSubtle: "#331F1D",
      resultNormal: "#37B083",
      resultNormalSubtle: "#123026",
      resultAbnormal: "#E0A03A",
      resultAbnormalSubtle: "#33260F",
      resultCritical: "#F36F72",
      resultCriticalSubtle: "#3A1A1C",
    },
  },
};
