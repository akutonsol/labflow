import { describe, it, expect } from "vitest";
import { labflow } from "../../theme/themes/labflow.js";
import type { SemanticTone } from "../../domain/definitions.js";
import type { SemanticColorTokens } from "../../theme/tokens/semantic.js";

/** WCAG relative-luminance contrast for two hex colors (alpha ignored). */
function contrast(fg: string, bg: string): number {
  const toRgb = (hex: string): [number, number, number] => {
    const h = hex.replace("#", "").slice(0, 6);
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = ([r, g, b]: [number, number, number]) =>
    0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const l1 = lum(toRgb(fg));
  const l2 = lum(toRgb(bg));
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** Each badge tone's (text token, background token) in the theme color set. */
const TONE_TOKENS: Record<
  SemanticTone,
  [keyof SemanticColorTokens, keyof SemanticColorTokens]
> = {
  neutral: ["textMuted", "surfaceSunken"],
  info: ["info", "infoSubtle"],
  brand: ["brandText", "brandSubtle"],
  success: ["success", "successSubtle"],
  warning: ["warning", "warningSubtle"],
  danger: ["danger", "dangerSubtle"],
  critical: ["resultCritical", "resultCriticalSubtle"],
};

describe("badge tone contrast (WCAG AA, small text ≥ 4.5)", () => {
  for (const scheme of ["light", "dark"] as const) {
    const colors = labflow[scheme].color;
    for (const [tone, [fgKey, bgKey]] of Object.entries(TONE_TOKENS)) {
      it(`${scheme}: ${tone}`, () => {
        const ratio = contrast(colors[fgKey], colors[bgKey]);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
