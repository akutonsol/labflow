/**
 * Compiles the LabFlow theme to `src/styles/theme.generated.css`.
 *
 *   npm run theme:generate   → write the file
 *   npm run theme:check      → verify the committed file is up to date (CI gate)
 *
 * The generated CSS is committed so buyers can run the project without a
 * separate generation step. `theme:check` fails if the committed output drifts
 * from what the theme source would produce, keeping the two in lockstep.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { labflow } from "../src/theme/themes/labflow.js";
import { themeToCss } from "../src/theme/build/css.js";

const here = dirname(fileURLToPath(import.meta.url));
const outFile = resolve(here, "../src/styles/theme.generated.css");

const banner =
  "/* AUTO-GENERATED — do not edit. Source: src/theme/themes/labflow.ts. Run `npm run theme:generate`. */\n";
const css = banner + themeToCss(labflow);

const check = process.argv.includes("--check");

if (check) {
  let current = "";
  try {
    current = readFileSync(outFile, "utf8");
  } catch {
    console.error(
      "✗ theme:check — src/styles/theme.generated.css is missing. Run `npm run theme:generate`.",
    );
    process.exit(1);
  }
  if (current !== css) {
    console.error(
      "✗ theme:check — src/styles/theme.generated.css is stale. Run `npm run theme:generate` and commit the result.",
    );
    process.exit(1);
  }
  console.log("✓ theme:check — generated CSS is up to date.");
} else {
  writeFileSync(outFile, css, "utf8");
  console.log("✓ theme:generate — wrote src/styles/theme.generated.css");
}
