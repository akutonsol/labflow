import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

export default tseslint.config(
  {
    ignores: [
      "dist",
      "node_modules",
      "src/styles/theme.generated.css",
      "coverage",
    ],
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "no-empty": ["error", { allowEmptyCatch: true }],
    },
  },
  // Node-context files (build scripts, Vite config).
  {
    files: ["scripts/**/*.ts", "vite.config.ts", "eslint.config.js"],
    languageOptions: {
      globals: globals.node,
    },
  },
  // Domain presentation boundary: status/display primitives and the /foundation
  // preview must stay Zod-free. They import the lightweight `src/domain/
  // definitions.js`, never Zod, the schema-bearing `domain/index` barrel, the
  // schema modules, or the data layer. Keeps runtime validation out of the bundle.
  {
    files: [
      "src/components/status/**/*.{ts,tsx}",
      "src/components/display/**/*.{ts,tsx}",
      "src/components/data/**/*.{ts,tsx}",
      "src/components/charts/**/*.{ts,tsx}",
      "src/preview/**/*.{ts,tsx}",
      // Feature UI + columns: presentational, Zod-free. The adapter (the sole
      // data boundary) lives under model/ and is not covered here.
      "src/features/orders/list/components/**/*.{ts,tsx}",
      "src/features/orders/list/columns/**/*.{ts,tsx}",
      "src/features/orders/detail/components/**/*.{ts,tsx}",
      "src/features/orders/detail/columns/**/*.{ts,tsx}",
      // Create-order UI stays Zod-free: it consumes the schema/resolver only
      // through the model barrel (a relative import) and @hookform/resolvers,
      // never `zod` or a schema module directly. The schema factory lives under
      // model/ (formSchema.ts) — the sole in-feature Zod importer.
      "src/features/orders/create/components/**/*.{ts,tsx}",
      "src/features/orders/create/columns/**/*.{ts,tsx}",
      // Test Catalog UI + columns: read-only, presentational, Zod-free. The
      // adapter (the sole data boundary) lives under model/ and is not here.
      "src/features/orders/catalog/components/**/*.{ts,tsx}",
      "src/features/orders/catalog/columns/**/*.{ts,tsx}",
      // Specimen list UI + columns: read-only, presentational, Zod-free. The
      // adapter (the sole data boundary) lives under model/ and is not here.
      "src/features/specimens/list/components/**/*.{ts,tsx}",
      "src/features/specimens/list/columns/**/*.{ts,tsx}",
      // Accessioning workspace UI: presentational, Zod-free. Its local form uses
      // the generic form primitives + a pure validator (no RHF/Zod). The adapter
      // (the sole data boundary) lives under model/ and is not here.
      "src/features/specimens/accessioning/components/**/*.{ts,tsx}",
      // Specimen detail UI: read-only, presentational, Zod-free. The adapter
      // (the sole data boundary) lives under model/ and is not here.
      "src/features/specimens/detail/components/**/*.{ts,tsx}",
      // Unified work queue UI + columns: read-only, presentational, Zod-free.
      // The adapter (the sole data boundary) lives under model/ and is not here.
      "src/features/work-queues/shared/components/**/*.{ts,tsx}",
      "src/features/work-queues/list/components/**/*.{ts,tsx}",
      "src/features/work-queues/department/components/**/*.{ts,tsx}",
      "src/features/work-queues/detail/components/**/*.{ts,tsx}",
      // Results Registry UI + columns: read-only, presentational, Zod-free. The
      // adapter (the sole data boundary) lives under model/ and is not here.
      "src/features/results/list/components/**/*.{ts,tsx}",
      "src/features/results/list/columns/**/*.{ts,tsx}",
      // Result Entry Workbench UI: presentation-only, Zod-free. Its local draft
      // uses the generic form primitives + a pure validator (no RHF/Zod). The
      // adapter (the sole data boundary) lives under model/ and is not here.
      "src/features/results/workbench/components/**/*.{ts,tsx}",
      // Critical Results workspace UI: read-only + presentation-only acknowledgment
      // demo, Zod-free. Its local form uses the generic form primitives + a pure
      // validator (no RHF/Zod). The adapter (the sole data boundary) is under model/.
      "src/features/results/critical/components/**/*.{ts,tsx}",
      // Report Preview UI: read-only, print-optimized, Zod-free. The adapter (the
      // sole data boundary) lives under model/ and is not here.
      "src/features/results/report/components/**/*.{ts,tsx}",
      // Quality Control overview UI: read-only, Zod-free (a status-distribution
      // chart + tables). The adapter (the sole data boundary) is under model/.
      "src/features/quality-control/overview/components/**/*.{ts,tsx}",
      // Quality Control runs registry UI + columns: read-only, presentational,
      // Zod-free. The adapter (the sole data boundary) lives under model/.
      "src/features/quality-control/runs/components/**/*.{ts,tsx}",
      "src/features/quality-control/runs/columns/**/*.{ts,tsx}",
      // Quality Control run detail UI: read-only, presentational, Zod-free. The
      // adapter (the sole data boundary) lives under model/.
      "src/features/quality-control/detail/components/**/*.{ts,tsx}",
      // Equipment registry UI + columns: read-only, presentational, Zod-free. The
      // adapter (the sole data boundary) lives under model/.
      "src/features/equipment/list/components/**/*.{ts,tsx}",
      "src/features/equipment/list/columns/**/*.{ts,tsx}",
      // Equipment detail UI: read-only, presentational, Zod-free. The adapter (the
      // sole data boundary) lives under model/.
      "src/features/equipment/detail/components/**/*.{ts,tsx}",
      // Inventory registry UI + columns: read-only, presentational, Zod-free. The
      // adapter (the sole data boundary) lives under model/.
      "src/features/inventory/list/components/**/*.{ts,tsx}",
      "src/features/inventory/list/columns/**/*.{ts,tsx}",
      // Reagents & Supplies browser UI: read-only, presentational, Zod-free. The
      // adapter (the sole data boundary) lives under model/.
      "src/features/inventory/items/components/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "zod",
              message:
                "Presentation code must not import Zod. Use the lightweight src/domain/definitions.js.",
            },
          ],
          patterns: [
            {
              group: ["**/domain/index", "**/domain/index.js"],
              message:
                "Import the lightweight src/domain/definitions.js, not the schema-bearing domain barrel.",
            },
            {
              group: [
                "**/schemas",
                "**/schemas.js",
                "**/classificationSchemas",
                "**/classificationSchemas.js",
              ],
              message: "Presentation code must not import Zod schema modules.",
            },
            {
              // The repository/fixtures data layer (src/data/*) — distinct from
              // the src/components/data component layer. The transitive
              // boundary test (src/components/boundary.test.ts) additionally
              // enforces this via resolved absolute paths.
              group: [
                "**/repositories/**",
                "**/fixtures/**",
                "**/*Repository*",
              ],
              message:
                "Presentation code must not import repositories or fixtures.",
            },
          ],
        },
      ],
    },
  },
);
