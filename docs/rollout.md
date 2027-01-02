# Rollout: build derailleur and restyle the three apps together

Status: started 2026-12-29. derailleur `v0.3.0` is the current release.
ESRI Exporter is still on `v0.1.1`.
Tracked in [#13](https://github.com/nickmagruder/derailleur/issues/13).

## The approach

derailleur and the three restyles (ESRI Exporter, CrashMap, Portfolio) move
**in unison**. No app waits for derailleur to be finished, and derailleur isn't
designed further in the abstract. Each restyle shows what's missing or wrong,
and the fix goes into derailleur, not into the app.

For each gap a restyle finds:

1. Open an issue here naming the app and what it needed.
2. Fix it in derailleur, with a test, and update
   [design-spec.md](design-spec.md) when a token or rule changes.
3. Tag a release, then re-add the item in the app at the new tag.

An app keeps no local fork of a derailleur item. Something only that app needs
can stay in the app.

## Order

ESRI Exporter goes first, as the trial run: it has one screen, so it tests the
install and the basic components cheaply. CrashMap exercises the data colors,
filter bar and detail panel. The order after ESRI Exporter is not decided.

Plan one app at a time, when its restyle starts, so the plan uses what the
previous one taught.

## ESRI Exporter ([#14](https://github.com/nickmagruder/derailleur/issues/14))

Repo: <https://github.com/nickmagruder/esri-exporter>. Facts checked
2026-12-29:

- `frontend/` is Vite 8, React 19 and Tailwind 4.3, with TanStack Query.
  The Flask backend doesn't need to change for a restyle.
- No shadcn yet (no `components.json`), so it needs `shadcn init` before the
  first `shadcn add`. It also has no `@/*` path alias, which needs adding
  before `shadcn init`.
- The whole UI is `App.tsx`, `form.component.tsx` and two plain CSS files.
- `styles/global.css` overrides the font stack and date input padding to keep
  control heights equal. Recheck both against the derailleur theme and remove
  what it replaces.
- `index.html` sets `data-theme="light"` and has a stale description. Dark mode
  needs the color mode script from the [README](../README.md#color-mode).
- The spec asks for the form in a left column, with results and log on the
  right. Check what results and log the API can supply before planning the
  right column. The log of this visit's exports, kept in memory, is part of the
  restyle; a saved "recent runs" table is a separate feature and isn't.

## CrashMap ([#15](https://github.com/nickmagruder/derailleur/issues/15))

Repo: <https://github.com/nickmagruder/crashmap>.

- Next.js 16, React 19, Tailwind 4, already on shadcn with its own
  `components/ui/`. The work is replacing components, not installing shadcn.
  `Button` differs from stock shadcn: see the
  [README](../README.md#replacing-stock-shadcn-components).
- Replaces the neutral theme and Geist fonts.
- It uses `next-themes`, and its map picks the basemap from the theme. Give
  `ColorModeToggle` the `mode` and `onModeChange` from `next-themes`, as the
  [README](../README.md#color-mode) shows; this needs `v0.3.0`
  or later.
- Its severity dots are circles in the level colors (the "Accessible colors"
  setting keeps its own palette), not level marks, with a thin outline because
  several of the fills are below 3:1 contrast on their own
  ([crashmap#227](https://github.com/nickmagruder/crashmap/issues/227),
  [crashmap#383](https://github.com/nickmagruder/crashmap/issues/383)). This is
  on its `staging` branch until the restyle is released. Level marks and chart
  colors are still untested against its real basemaps.

## Portfolio ([#16](https://github.com/nickmagruder/derailleur/issues/16))

The spec asks for a move to Next.js with static pages, projects as a table. It
is a framework move as well as a restyle, so plan the two as separate steps.

## What's unproven

- No component has been checked with a real screen reader. Do it during the
  ESRI Exporter restyle at the latest
  ([#17](https://github.com/nickmagruder/derailleur/issues/17)).
- The install into an existing app is tried only on ESRI Exporter. See the
  [README](../README.md#installing-into-an-existing-app).
- See "Not yet verified" in [design-spec.md](design-spec.md#not-yet-verified).
