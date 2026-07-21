# Customization

LabFlow's look is driven by a small, typed design-token system. You rarely touch
component code to re-skin the product — you change tokens and regenerate.

## The three tiers

1. **Primitive tokens** — `src/theme/tokens/primitive.ts`
   Brand-agnostic raw scales (spacing, radii, type sizes, durations, easing,
   z-index, breakpoints). No colors. Change these only to reshape the whole
   scale system.

2. **Semantic contract** — `src/theme/tokens/semantic.ts`
   The fixed set of meaning-carrying token names components are allowed to use
   (`surface`, `text`, `brand`, `resultCritical`, `radiusCard`, …). Components
   consume **only** these. The `CSS_VAR` map is the single source that drives
   both CSS generation and the Tailwind mapping.

3. **Theme values** — `src/theme/themes/labflow.ts`
   The actual LabFlow colors, radii, fonts, shadows, and motion that fill the
   contract, per light and dark scheme. **This is the file you edit to rebrand.**

## Changing colors

1. Edit values in `src/theme/themes/labflow.ts` (both `light` and `dark`).
2. Regenerate the CSS:
   ```bash
   npm run theme:generate
   ```
3. Commit the updated `src/styles/theme.generated.css`.

`npm run theme:check` (part of `npm run verify`) fails if the committed CSS is
out of date, so the theme source and generated CSS can never silently drift.

> Keep contrast in mind: aim for WCAG AA (≥ 4.5:1 for normal text) on
> text/background and status-chip pairs in both modes.

## Light / dark / auto

The mode is controlled by attributes on `<html>`:

- `data-theme="labflow"` — selects the theme.
- `data-mode="light" | "dark" | "auto"` — selects the scheme. `auto` follows the
  OS `prefers-color-scheme`.

The flagship **light** theme is established by static HTML with **no JavaScript**.
`src/theme-mode/` provides a small provider (`ThemeModeProvider`), a hook
(`useThemeMode`), and a `ModeToggle` that persist the choice to
`localStorage` under the key `labflow-theme-mode` (with a safe fallback when
storage is unavailable). A tiny inline script in `index.html` restores a saved
preference before first paint to avoid a flash.

## Using tokens in components

Consume semantic Tailwind utilities — never raw colors:

```tsx
<div className="bg-surface text-fg border border-border rounded-card shadow-md">
  <span className="text-brand-text">Brand text</span>
</div>
```

Available namespaces (mapped in `src/styles/app.css` via `@theme inline`):
surfaces (`bg-canvas`, `bg-surface`, `bg-surface-raised`, …), text (`text-fg`,
`text-fg-muted`, …), borders (`border-border`, `border-divider`, `ring-ring`),
brand (`bg-brand`, `text-brand-text`, …), statuses (`text-success`,
`bg-status-completed-subtle`, `text-result-critical`, …), radii (`rounded-card`),
shadows (`shadow-md`), and fonts (`font-sans`, `font-numeric`).

## Adding a component

Put UI primitives under `src/components/ui/<Name>/`, export them through the
barrel `src/components/ui/index.ts`, use only semantic utilities, ensure a
visible focus ring, and add an adjacent `<Name>.test.tsx`.
