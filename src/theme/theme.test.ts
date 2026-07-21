import { describe, it, expect } from "vitest";
import { CSS_VAR } from "./tokens/semantic.js";
import type { Theme } from "./tokens/semantic.js";
import { labflow } from "./themes/labflow.js";
import { themeToCss } from "./build/css.js";

describe("semantic contract completeness", () => {
  const css = themeToCss(labflow);

  it("emits every semantic CSS variable declared in the contract", () => {
    for (const varName of Object.keys(CSS_VAR)) {
      expect(css).toContain(`--${varName}:`);
    }
  });

  it("resolves every color token in BOTH light and dark schemes", () => {
    // Base block carries light colors; dark block carries dark colors. If any
    // color path were missing from a scheme, generation would have thrown.
    const colorVars = Object.entries(CSS_VAR).filter(([, p]) =>
      p.startsWith("color."),
    );
    expect(colorVars.length).toBeGreaterThan(0);
    // Each color var appears at least twice (light base + dark override).
    for (const [varName] of colorVars) {
      const occurrences = css.split(`--${varName}:`).length - 1;
      expect(occurrences).toBeGreaterThanOrEqual(2);
    }
  });

  it("throws when a required semantic token is missing", () => {
    const broken = structuredClone(labflow) as Theme;
    // Remove a required token to prove the build fails loudly.
    delete (broken.light.color as unknown as Record<string, unknown>)
      .resultCritical;
    expect(() => themeToCss(broken)).toThrow(/resultCritical|did not resolve/);
  });
});

describe("theme CSS generation", () => {
  it("is deterministic (identical output across calls)", () => {
    expect(themeToCss(labflow)).toBe(themeToCss(labflow));
  });

  it("produces the light base selector with no JS required", () => {
    const css = themeToCss(labflow);
    expect(css).toContain(`[data-theme="labflow"] {`);
    // Mode-invariant + light values live on the base selector.
    expect(css).toContain("--lf-radius-card:");
    expect(css).toContain(`--lf-canvas: ${labflow.light.color.canvas};`);
  });

  it("produces explicit dark, .dark, and prefers-color-scheme auto blocks", () => {
    const css = themeToCss(labflow);
    expect(css).toContain(`[data-theme="labflow"][data-mode="dark"]`);
    expect(css).toContain(`[data-theme="labflow"].dark`);
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    expect(css).toContain(`[data-theme="labflow"][data-mode="auto"]`);
    expect(css).toContain(`--lf-canvas: ${labflow.dark.color.canvas};`);
  });
});
