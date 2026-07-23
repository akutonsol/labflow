# Third-Party Notices

LabFlow bundles and builds upon the open-source components below. Each remains
under its own license (see [LICENSE.md](LICENSE.md) for how this relates to the
LabFlow commercial license). Versions reflect what was installed at scaffold
time; consult `package-lock.json` for exact resolved versions.

"Bundled in production" = the component's code/assets ship inside the built
`dist/` output delivered to end users. Development-only tools are **not** shipped.

All licenses below are permissive (MIT / ISC / Apache-2.0 / SIL OFL-1.1). Their
license texts are distributed inside each package under `node_modules/<pkg>/`
and must be preserved when redistributing source.

## Runtime dependencies (bundled in production)

| Package                    | Purpose                                                  | License     | Source                                             | Attribution                                                    | Bundled                                                          |
| -------------------------- | -------------------------------------------------------- | ----------- | -------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------- |
| react                      | UI library                                               | MIT         | https://github.com/facebook/react                  | Keep MIT license text                                          | Yes                                                              |
| react-dom                  | React DOM renderer                                       | MIT         | https://github.com/facebook/react                  | Keep MIT license text                                          | Yes                                                              |
| react-router-dom           | Client-side routing                                      | MIT         | https://github.com/remix-run/react-router          | Keep MIT license text                                          | Yes                                                              |
| @tanstack/react-table      | Headless table state (DataTable)                         | MIT         | https://github.com/TanStack/table                  | Keep MIT license text                                          | Yes (lazy /foundation chunk)                                     |
| recharts                   | Charting (dashboard + QC overview visualizations)        | MIT         | https://github.com/recharts/recharts               | Keep MIT license text                                          | Yes (shared lazy `charts-` chunk: /dashboard + /quality-control) |
| react-hook-form            | Form state (Create Order workflow)                       | MIT         | https://github.com/react-hook-form/react-hook-form | Keep MIT license text                                          | Yes (lazy /orders/new chunk)                                     |
| zod                        | Schema validation (Create Order + data-integrity checks) | MIT         | https://github.com/colinhacks/zod                  | Keep MIT license text                                          | Yes (lazy /orders/new chunk)                                     |
| @hookform/resolvers        | RHF ↔ Zod bridge (Create Order)                          | MIT         | https://github.com/react-hook-form/resolvers       | Keep MIT license text                                          | Yes (lazy /orders/new chunk)                                     |
| lucide-react               | Icon set                                                 | ISC         | https://github.com/lucide-icons/lucide             | Keep ISC license text                                          | Yes (tree-shaken)                                                |
| @fontsource-variable/inter | Inter Variable font (self-hosted)                        | SIL OFL-1.1 | https://github.com/fontsource/font-files           | **Keep OFL-1.1 license text; do not sell the font on its own** | Yes (woff2)                                                      |

> **Fonts:** Inter is licensed under the SIL Open Font License 1.1. It is
> redistributable inside a product like LabFlow, but the OFL text must travel
> with it and the font may not be sold as a standalone item. No font CDN and no
> externally hosted runtime assets are used — the woff2 files are bundled locally.

## Development dependencies (NOT shipped to end users)

| Package                     | Purpose                                   | License    |
| --------------------------- | ----------------------------------------- | ---------- |
| vite                        | Build tool / dev server                   | MIT        |
| @vitejs/plugin-react        | React plugin for Vite                     | MIT        |
| tailwindcss                 | CSS framework                             | MIT        |
| @tailwindcss/vite           | Tailwind Vite integration                 | MIT        |
| typescript                  | Language / type-checker                   | Apache-2.0 |
| vitest                      | Test runner                               | MIT        |
| jsdom                       | DOM environment for tests                 | MIT        |
| @testing-library/react      | Component testing                         | MIT        |
| @testing-library/dom        | DOM testing utilities                     | MIT        |
| @testing-library/user-event | User-interaction testing                  | MIT        |
| @testing-library/jest-dom   | DOM matchers                              | MIT        |
| eslint                      | Linter                                    | MIT        |
| @eslint/js                  | ESLint JS recommended config              | MIT        |
| typescript-eslint           | TypeScript ESLint tooling                 | MIT        |
| eslint-plugin-react-hooks   | React hooks lint rules                    | MIT        |
| eslint-plugin-react-refresh | Fast-refresh lint rules                   | MIT        |
| globals                     | Global-variable definitions               | MIT        |
| prettier                    | Formatter                                 | MIT        |
| tsx                         | TypeScript script execution (theme build) | MIT        |

## No paid, commercial-tier, or private dependencies

LabFlow uses **no** paid, "pro"/commercial-tier, private-registry, or private-repo
dependencies. Everything above installs from the public npm registry.
