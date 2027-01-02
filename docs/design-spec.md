# derailleur design spec

Date: 2026-12-29. Status: version 1, approved 2027-01-01.

derailleur is one design language for several apps: quiet, dense and led by
type. Hairline rules and tables do the work that shadows and large cards often
do. It is delivered as a [shadcn registry](https://ui.shadcn.com/docs/registry)
for React 19 and Tailwind v4.

## Principles

1. **Content first.** No decoration that carries no information.
2. **Dense, not cramped.** Show many rows at once; keep targets large enough.
3. **One primary color.** Teal marks actions and links. Data colors are separate.
4. **Never color alone.** Pair color with text, shape or size.
5. **Light and dark are both designed.** Dark is not an inversion.
6. **Fast and accessible are requirements**, not polish: WCAG 2.1 AA.

## Color

Token names follow shadcn, so its components pick up these colors. In shadcn,
`accent` means the hover surface, so the brand teal is `primary`. Stock shadcn
components do not meet the size and focus rules below (36px controls, a
half-opacity ring), so derailleur ships its own versions. `sidebar-*` tokens
are not defined until a sidebar ships.

| Token                          | Light     | Dark      | Use                          |
| ------------------------------ | --------- | --------- | ---------------------------- |
| `background`                   | `#f4f6f6` | `#0f1314` | Page                         |
| `foreground`                   | `#101617` | `#dfe6e6` | Text                         |
| `card`, `popover`              | `#ffffff` | `#171d1e` | Raised surfaces              |
| `primary`, `ring`              | `#0a6b63` | `#4fd1c0` | Actions, links, focus        |
| `primary-foreground`           | `#ffffff` | `#062421` | Text on primary              |
| `secondary`, `muted`, `accent` | `#e9eeee` | `#222a2b` | Hover and quiet fills        |
| `muted-foreground`             | `#4d595c` | `#93a1a3` | Secondary text               |
| `border`                       | `#d3dada` | `#2a3335` | Hairline rules               |
| `input`                        | `#6f7d7f` | `#687678` | Control borders              |
| `destructive`                  | `#b3261e` | `#ff8a80` | Errors, irreversible actions |
| `destructive-foreground`       | `#ffffff` | `#2b0a08` | Text on destructive          |

`card-foreground`, `popover-foreground`, `secondary-foreground` and
`accent-foreground` equal `foreground`.

The theme also sets `color-scheme`, so the browser's own menus and scrollbars
follow the color mode.

`border` is for separators only. Anything a person must see to use a control
takes `input` or `ring`. Both are at least 3:1 on `background`, `card` and
`muted` in both color modes; the text pairs above are at least 4.5:1.

## Data color

| Role                       | Tokens                 | Light                                   | Dark                                    |
| -------------------------- | ---------------------- | --------------------------------------- | --------------------------------------- |
| Categorical                | `chart-1` to `chart-3` | `#257de0` `#f47230` `#00b894`           | `#338ced` `#e76624` `#00a888`           |
| Extra categories           | `chart-4`, `chart-5`   | `#f2a600` `#ee7fac`                     | `#d28e05` `#e24d8b`                     |
| Level: 1 to 3, low to high | `level-1` to `level-3` | `#f08a4b` `#c4471c` `#7a1308`           | `#a8462a` `#e2703f` `#ffc2a1`           |
| Level: none or unknown     | `level-none`           | `#6b7280`                               | `#9ca3af`                               |
| Sequential, low to high    | `seq-1` to `seq-4`     | `#6da7ec` `#3b82d6` `#1f5fae` `#0e3d7e` | `#2f6fc4` `#4f93e6` `#86b8f2` `#cce3fd` |

Rules:

- Prefer three categories or fewer. Use `chart-4` and `chart-5` only when
  unavoidable, and label every series.
- Label series directly. Below 3:1 in light mode: `chart-2` to `chart-5`,
  `level-1` and `seq-1`. Below 3:1 in dark mode: `level-1` on `card`
  and `muted`, and `seq-1` on `muted`.
- Level marks always have a 1px `foreground` outline, grow with the level
  and have a text legend. The app always
  passes the name; level 0 covers both none and unknown.
- "More" is always the step farthest from the background.
- A diverging scale is not defined yet.

## Typography

- **Sans:** IBM Plex Sans 400, 500, 600.
- **Mono:** IBM Plex Mono 400, 500, for labels, metadata, IDs and code.
- Self-hosted, Latin subset: `next/font` in Next.js, `@fontsource` elsewhere.
  The mono item installs 400; an app that needs 500 adds it.
  Both families are under the SIL Open Font License.

| Step        | Size             | Line height | Use                              |
| ----------- | ---------------- | ----------- | -------------------------------- |
| `text-xs`   | 0.8125rem (13px) | 1.4         | Labels, table headers, metadata  |
| `text-base` | 0.9375rem (15px) | 1.55        | Body, tables, controls           |
| `text-lg`   | 1.125rem (18px)  | 1.5         | Lead paragraph, long text        |
| `text-xl`   | 1.375rem (22px)  | 1.2         | App screen title                 |
| `text-2xl`  | 1.75rem (28px)   | 1.15        | Section title on portfolio pages |
| `text-4xl`  | 2.75rem (44px)   | 1.15        | Portfolio hero, one per page     |

Text inputs use 1rem below 640px (`text-[1rem] sm:text-base`), so iOS does not
zoom on focus. There are no custom size names: `tailwind-merge` drops them.
`text-sm` is 0.875rem, kept for stock components; derailleur's own use the
steps above. Long text, such as an article, is set in `text-lg`, about 65 to 75
characters a line. Links in running text are underlined, because color alone
does not set them apart. Numbers in columns use `tabular-nums` and align right.
Mono labels are lowercase section markers; write the text in the case you mean
rather than transforming it.

## Space, shape and motion

- Spacing uses Tailwind's 4px scale. Page gutter: 32px, 16px below 640px.
- Radius: 2px on controls, 3px on cards and popovers. No pill shapes, except
  the switch, whose shape says what it is.
- Borders, not shadows, separate surfaces. A shadow is allowed only on
  content floating over a map or other content.
- Controls are at least 44px tall. A checkbox's 20px box sits in a 44px square
  that takes the press. These are house rules, stricter than WCAG 2.1 AA requires.
- Focus: a 2px `ring` outline, offset 2px, on every interactive element.
- Motion explains a change and nothing else: 120ms for hover and press,
  180ms for popovers and sheets, `ease-out`. With
  `prefers-reduced-motion: reduce`, durations drop to near zero.
- A sheet slides up as its overlay fades in, and closes at once. With reduced
  motion it appears in place.
- From outside, only a press on its overlay closes a sheet. A press on anything
  else, such as a toast, leaves it open.

## Theme file

The registry's theme item produces this shape (color values from the tables
above). The two font items set `--font-sans` and `--font-mono`; the mono item
targets `code, kbd, samp, pre`, not the whole page. Install `theme` by name
first, or an app's own tokens stay. The app supplies the class-based `dark`
variant; `shadcn init` writes `@custom-variant dark (&:is(.dark *));`.

```css
:root {
  --background: #f4f6f6;
  --primary: #0a6b63;
  /* every color token above, light */
  --radius: 3px;
}

.dark {
  --background: #0f1314;
  --primary: #4fd1c0;
  /* every color token above, dark */
}

@theme inline {
  --color-background: var(--background);
  --color-primary: var(--primary);
  /* one --color-* per color token */
  --radius-sm: 2px;
  --radius-md: 2px;
  --radius-lg: 3px;
  --radius-xl: 3px;
  --text-xs: 0.8125rem;
  --text-xs--line-height: 1.4;
  --text-sm: 0.875rem;
  --text-base: 0.9375rem;
  --text-base--line-height: 1.55;
  --text-lg: 1.125rem;
  --text-lg--line-height: 1.5;
  --text-xl: 1.375rem;
  --text-xl--line-height: 1.2;
  --text-2xl: 1.75rem;
  --text-2xl--line-height: 1.15;
  --text-4xl: 2.75rem;
  --text-4xl--line-height: 1.15;
  --transition-duration-fast: 120ms;
  --transition-duration-slow: 180ms;
}
```

## Components and blocks

App header, filter bar and detail panel are blocks; the rest are components
(see [the glossary](../GLOSSARY.md)). First set, chosen from what the three apps need:

| Name                                             | Notes                                                                                          |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Button                                           | Primary, ghost (bordered) and destructive; `aria-disabled`, not `disabled`, while pending      |
| Field, Input, Select, Textarea, Checkbox, Switch | Visible label above; `Field` adds "(required)" to a required one; errors in text               |
| Table                                            | Real `table`, `th` with `scope`, a `caption`; its own named box scrolls and is then a Tab stop |
| Card                                             | Border, 3px radius, no shadow                                                                  |
| Tag                                              | Read-only filter or status chip                                                                |
| App header                                       | Name, optional links, color mode toggle; wraps on narrow screens                               |
| Filter bar                                       | One row above the content it filters; wraps                                                    |
| Detail panel                                     | Right side on wide screens, sheet on narrow; keeps focus when the window crosses between them  |
| Level mark                                       | Four ordered steps: ring, circle, square, diamond, growing in size, with a text name           |
| Status message                                   | `role="status"`, or `alert` for errors; icon or mark plus words                                |
| Color mode toggle                                | One 44px icon button; keeps the choice, or takes it from the app's theme provider              |

The color mode toggle at rest shows a sun or a moon to match the page, picked by
CSS from the `.dark` class. Each click shows the new mode's icon (sun, moon or
monitor) with its name in small text below, which takes no clicks and doesn't
move the header; two seconds after the last click the button rests again. The
order is system, the opposite of the system's look, the same as it, system, so
the first click always changes the page. Its accessible name and hover text give
the chosen mode.

Charts use shadcn's chart component with the tokens above.

## Portfolio pages and app screens

|         | Portfolio pages                      | App screens                              |
| ------- | ------------------------------------ | ---------------------------------------- |
| Width   | Up to 1160px, centered               | Full width                               |
| Title   | `text-4xl`, once                     | `text-xl`, or visually hidden over a map |
| Density | 32 to 48px between sections          | 12 to 24px between regions               |
| Layout  | Intro, project table, skills columns | Filter bar, main view, side panel        |

## Speed budgets

For portfolio pages:

| Measure                   | Budget          |
| ------------------------- | --------------- |
| Largest Contentful Paint  | 2.5s or less    |
| Interaction to Next Paint | 200ms or less   |
| Cumulative Layout Shift   | 0.1 or less     |
| Page weight               | Less than 500KB |

App screens have no budgets yet.

## Apps

- **Portfolio:** moves to Next.js with static pages. Projects are a table, one
  row each, with the name as the link. It stays plain: no display face and no
  signature moment.
- **CrashMap:** filter bar over the map, detail panel on the right with a
  nearby-crashes table. Replaces the current neutral theme and Geist fonts.
- **ESRI Exporter:** form column on the left, results and log on the right.
  A "recent runs" table is a feature idea, not part of this spec.

## Not yet verified

- Level marks and chart colors against real map basemaps. The level colors are
  checked only as CrashMap's outlined circles, on the light and dark basemaps.
- Mobile layouts beyond a no-sideways-scroll check of the mockups at 375px.
- Any component with a real screen reader. `npm run check:browser` checks keyboard
  use, and the names and states the browser hands to one, but not what it says.
- Windows contrast themes. `npm run check:browser` checks forced colors with the
  browser's own switch, in one light palette.
- No page has been measured against the speed budgets.
