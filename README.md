# LabFlow

**Laboratory & Diagnostic Center admin dashboard — frontend template.**

LabFlow is a polished, self-contained frontend template for developers and
agencies building laboratory, pathology, diagnostic-center, and
specimen-management **user interfaces**. It is built with Vite, React, TypeScript,
and Tailwind CSS 4, on top of an original clinical teal / blue-green design
system with full light and dark modes.

## What this is (and is not)

- ✅ A **frontend demonstration template**. All people, organizations, specimens,
  results, and operational figures shown are **fictional** and for demonstration
  only.
- ❌ **Not a production LIMS** (Laboratory Information Management System).
- ❌ **No backend, database, or external medical integrations** are included.
- ❌ Makes **no HIPAA, regulatory, clinical-validation, or production-readiness
  claims**. Status labels such as "critical" or "abnormal" are **visual UI states
  in a template**, not medical assertions or diagnostic guidance.

You are responsible for any backend, data handling, security, compliance, and
validation work required for a real application.

## Tech stack

| Area    | Choice                                              |
| ------- | --------------------------------------------------- |
| Build   | Vite 8                                              |
| UI      | React 19 + TypeScript                               |
| Styling | Tailwind CSS 4 (CSS-first) + semantic design tokens |
| Routing | React Router                                        |
| Charts  | Recharts                                            |
| Forms   | React Hook Form + Zod                               |
| Icons   | lucide-react                                        |
| Font    | Inter Variable (self-hosted, OFL)                   |
| Testing | Vitest + Testing Library                            |
| Quality | ESLint + Prettier + strict TypeScript               |

No design-system dependency, private package, or backend service is required —
the template is completely self-contained.

## Getting started

```bash
npm install
npm run dev      # start the dev server
```

Open the printed local URL. The app opens on the **dashboard** inside the
responsive application shell (sidebar, header, breadcrumbs). Live feature routes
so far: the **operations dashboard** (`/dashboard`), the **orders list**
(`/orders`), **order details** (`/orders/:orderId`), the interactive
presentation-only **create-order** workflow (`/orders/new`), the read-only
**test catalog browser** (`/orders/test-catalog`), the read-only **specimen
list** (`/specimens`), the presentation-only **accessioning workspace**
(`/specimens/accessioning`), the read-only **specimen detail** record
(`/specimens/:specimenId`), the read-only **unified work queue**
(`/work-queues`), the read-only, department-scoped **department work queue**
(`/work-queues/:departmentId`), the read-only **work-item detail**
(`/work-queues/items/:workItemId`), the read-only **results registry**
(`/results`), the presentation-only **result entry workbench**
(`/results/items/:workItemId`), the read-only **critical results workspace**
(`/results/critical`), the read-only, print-optimized **order report preview**
(`/results/reports/:orderId`), the read-only **quality control overview**
(`/quality-control`), the read-only **QC runs registry**
(`/quality-control/runs`), the read-only **QC run detail**
(`/quality-control/runs/:qcRunId`), the read-only **equipment registry**
(`/equipment`), the read-only **equipment detail** (`/equipment/:equipmentId`),
the read-only **inventory registry** (`/inventory`), and the read-only
**reagents & supplies browser** (`/inventory/items`).
The remaining operational routes render intentional module placeholders. The
standalone **design foundation preview** lives at `/foundation`.

## Scripts

| Script                   | Purpose                                                    |
| ------------------------ | ---------------------------------------------------------- |
| `npm run dev`            | Start the Vite dev server                                  |
| `npm run build`          | Type-check and build for production                        |
| `npm run preview`        | Preview the production build locally                       |
| `npm run typecheck`      | TypeScript, no emit                                        |
| `npm run lint`           | ESLint                                                     |
| `npm run format`         | Format with Prettier                                       |
| `npm run format:check`   | Check formatting (no writes)                               |
| `npm run test`           | Vitest (watch)                                             |
| `npm run test:run`       | Vitest (run once)                                          |
| `npm run theme:generate` | Regenerate `src/styles/theme.generated.css` from the theme |
| `npm run theme:check`    | Fail if the generated theme CSS is stale                   |
| `npm run verify`         | Run all non-mutating quality gates + production build      |

## Documentation

**Setup & foundation**

- [docs/INSTALLATION.md](docs/INSTALLATION.md) — requirements and setup
- [docs/CUSTOMIZATION.md](docs/CUSTOMIZATION.md) — theming, tokens, and modes
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — how the foundation is organized

**Product blueprint** (governs feature implementation)

- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) — product definition, personas, dashboard IA
- [docs/SCREEN_INVENTORY.md](docs/SCREEN_INVENTORY.md) — 38 planned screens + full route plan
- [docs/DOMAIN_MODEL.md](docs/DOMAIN_MODEL.md) — canonical terminology & relationships
- [docs/WORKFLOW_STATES.md](docs/WORKFLOW_STATES.md) — state, priority & exception contracts
- [docs/DEMO_DATA.md](docs/DEMO_DATA.md) — fictional demonstration-data strategy
- [docs/IMPLEMENTATION_ROADMAP.md](docs/IMPLEMENTATION_ROADMAP.md) — build order & UI patterns
- [docs/THEMEFOREST_SCOPE.md](docs/THEMEFOREST_SCOPE.md) — honest included / not-included / presentation-only matrix

The blueprint models a fictional laboratory (**Northstar Diagnostics**) for
demonstration only. LabFlow remains a frontend template — no backend, no real
clinical logic, and no compliance claims.

The blueprint is backed by typed, runtime-validated domain contracts (Zod) under
[src/domain/](src/domain/) with a deterministic demo clock in
[src/demo/clock.ts](src/demo/clock.ts). A coherent fictional dataset for
**Northstar Diagnostics** and a read-only query layer live in
[src/data/](src/data/). Screens are built on these in later phases.

## Licensing

The LabFlow application source is a commercial product. See
[LICENSE.md](LICENSE.md). Third-party dependencies retain their own licenses,
recorded in [THIRD_PARTY.md](THIRD_PARTY.md).
