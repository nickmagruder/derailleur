# derailleur

A design language and component registry: quiet, dense and led by type, with
light and dark color modes. Built for React 19 and Tailwind v4, and delivered
as a [shadcn registry](https://ui.shadcn.com/docs/registry).

**Version:** 0.3.0

The [design spec](docs/design-spec.md) has the colors, type, spacing and
component rules.

## Install

You need a React 19 and Tailwind v4 app with `components.json`
(`npx shadcn@latest init`, with the Radix base).

**1. Add the theme first, by name.** If another item pulls the theme in as a
dependency, the CLI can keep your app's own color tokens.

```bash
npx shadcn@latest add nickmagruder/derailleur/theme#v0.3.0
```

This replaces your color, radius and type-size tokens, and installs both IBM
Plex fonts.

**2. Add what you need.** Always include the `#v0.3.0` tag.

```bash
npx shadcn@latest add nickmagruder/derailleur/button#v0.3.0
```

| Item                                       | What it is                                 |
| ------------------------------------------ | ------------------------------------------ |
| `button`                                   | Primary, ghost and destructive             |
| `field`, `label`                           | Label, hint and error around a control     |
| `input`, `textarea`, `native-select`       | Text controls                              |
| `checkbox`, `switch`                       | Toggles; put a `label` beside each         |
| `table`                                    | Scrolls in its own named box               |
| `card`, `tag`, `status-message`            | Surfaces and messages                      |
| `level`, `level-mark`                      | Four ordered steps by shape, size and name |
| `app-header`, `filter-bar`, `detail-panel` | Layout blocks                              |
| `color-mode-toggle`                        | Light, dark and system, as one icon button |
| `color-mode-script`                        | No-flash head script                       |

**In a script or an agent's shell**, where nobody can answer the prompts, pass
`-y`. To add an item again after it changed, pass `-y -o`. Without them the CLI
can exit 0 and leave your files as they were.

```bash
npx shadcn@latest add nickmagruder/derailleur/button#v0.3.0 -y -o
```

### Installing into an existing app

What [ESRI Exporter](https://github.com/nickmagruder/esri-exporter) (Vite)
needed beyond the steps above:

- An `@/*` path alias in `tsconfig.json` and the app tsconfig, resolved by Vite,
  before `shadcn init`.
- After the theme, `--primary` in your CSS is `#0a6b63`. A grey value means the
  theme didn't apply.
- Removing the app's old `--font-sans` override in `@theme` (keep
  `@theme inline`), and the icon and Geist font packages from
  `init` once nothing imports them.
- With Knip, `src/components/ui/*.tsx` and `src/lib/color-mode.ts` as entries.
  With `react-refresh`, its `only-export-components` rule off for
  `components/ui`.
- `type="submit"` on a form's button: `Button` defaults to `type="button"`.
- A maximum height on long `Textarea`s, which grow with their content.

### Replacing stock shadcn components

The names match shadcn's, so the CLI asks before it overwrites a file you
already have. See what would change first:

```bash
npx shadcn@latest add nickmagruder/derailleur/button#v0.3.0 --diff
```

`Button` has no `default`, `outline`, `secondary` or `link` variant and no
`size` prop. Stock components that import it (dialogs, pagination and so on)
need those uses changed.

### Pending buttons

While an action runs, set `aria-disabled` on its button and ignore presses.
Don't use `disabled`: it drops keyboard focus. The button dims either way, but
`aria-disabled` doesn't stop clicks or a form's submit, so the handler must:

```tsx
<Button
  aria-disabled={pending}
  onClick={() => {
    if (!pending) void save();
  }}
>
  {pending ? 'Saving…' : 'Save'}
</Button>
```

### Toasts over an open sheet

Below 768px `DetailPanel` is a sheet, and from `v0.3.0` only a
press on its overlay closes it from outside, so touching a toast leaves it open.
Your toasts also need `pointer-events: auto`. An open sheet turns pointer events
off for the rest of the page, and without it the press goes through the toast,
and on the overlay that closes the sheet. Keyboard focus stays in the sheet, so
anything a toast offers must also be available another way.

## Color mode

Dark mode is the `.dark` class on `<html>`. Tailwind's `dark:` utilities follow
it when your CSS has a class-based variant, which `shadcn init` writes:

```css
@custom-variant dark (&:is(.dark *));
```

`ColorModeToggle` sets the class and remembers the choice. If your app already
has a theme provider (some `shadcn init` templates add one), pass it `mode` and
`onModeChange`: the toggle then shows your choice and asks for the next one, and
leaves storage and the page to the provider. Without those props it would undo
the provider's work.

`mode`, `onModeChange` and the `color-mode-script` item come with `v0.3.0`. At
`v0.1.8` the toggle installs `lib/color-mode.ts` itself.

With [next-themes](https://github.com/pacocoursey/next-themes), inside a
`<ThemeProvider attribute="class">`:

```tsx
'use client';

import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { ColorModeToggle } from '@/components/ui/color-mode-toggle';

const never = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // The server doesn't know the theme, so the first render must not either.
  const mounted = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const mode = mounted ? ((theme ?? 'system') as 'light' | 'dark' | 'system') : null;

  return <ColorModeToggle mode={mode} onModeChange={setTheme} />;
}
```

Without a theme provider, also add `color-mode-script`, which the toggle no
longer installs. To avoid a flash of the light theme on load, set the class before the page
paints. In Next.js:

```tsx
import { colorModeScript } from '@/lib/color-mode';

<html lang="en" suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: colorModeScript() }} />
  </head>
  <body>{children}</body>
</html>;
```

In Vite, put the same script in the `<head>` of `index.html`:

```html
<script>
  (function () {
    var m;
    try {
      m = localStorage.getItem('color-mode');
    } catch (e) {}
    var d = m === 'dark' || (m !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', d);
  })();
</script>
```

If you pass `storageKey` to the toggle, use the same key in the script.

## Fonts

The mono font installs at weight 400. In a Vite app, add 500 with:

```css
@import '@fontsource/ibm-plex-mono/500.css';
```

In a Next.js app, don't add that import. Load the fonts with `next/font`, list
`"500"` in the mono font's `weight`, and point `--font-sans` and `--font-mono`
at them. A font your `shadcn init` preset added stays imported;
remove it if nothing else uses it.

## Development

```bash
npm ci
npm run dev        # playground
npm run check      # everything CI checks that runs locally
npm run check:browser  # keyboard, names and states, forced colors
```

`check:browser` drives an installed Edge or Chrome and isn't part of CI. Run it
when a component's markup, focus or motion changes.

The app restyles that drive derailleur are planned in [docs/rollout.md](docs/rollout.md).

`scripts/smoke-install.ps1` installs a pushed ref into a fresh Next.js or Vite
app and builds it. `scripts/set-registry-ref.mjs` sets the ref that items use
to depend on each other; run it before tagging a release, and before smoke
testing any other ref, which must pin itself.

## Changelog

### 2027-01-02

- Docs: the design spec is approved as version 1. It adds a line length for long
  text, speed budgets for portfolio pages, and that the portfolio stays plain.

### 2027-01-01

- Docs: CrashMap uses the level colors on circles, on its `staging` branch; the
  level marks are still untested on its basemaps.

### 0.3.0 - 2026-12-31

- Release everything since `v0.1.8` as `v0.3.0`: the install commands and the
  same-repo dependencies in `registry.json` point at it. Versions 0.2.0 and
  0.2.1 were not tagged.
- `ColorModeToggle` is one 44px icon button. It shows a sun or moon to match the
  page, and for two seconds after a click, the chosen mode and its name. From
  system, the first click picks the look opposite to the system's.

### 0.2.1 - 2026-12-31

- `DetailPanel`: touching a toast no longer closes the sheet. Only a press on
  its overlay does.

### 0.2.0 - 2026-12-31

- `ColorModeToggle` takes `mode` and `onModeChange`, so an app's theme provider
  can own the choice.
- `lib/color-mode.ts` is its own item, `color-mode-script`. Apps without a theme
  provider now install it too; an app that already has the file keeps it.

### 0.1.8 - 2026-12-31

- Release everything since `v0.1.1` as `v0.1.8`: the install commands and the
  same-repo dependencies in `registry.json` point at it. Versions 0.1.2 to 0.1.7
  were not tagged. Upgrading a `checkbox` from `v0.1.1` needs the changes under
  0.1.7.

### 0.1.7 - 2026-12-30

- `checkbox` is now a real `<input type="checkbox">`, so it works before
  scripts load. Its 20px box sits in a 44px square, all of which takes a press.
- **Breaking:** it takes the standard `checked` and `onChange` instead of
  Radix's `onCheckedChange`, and `indeterminate` instead of
  `checked="indeterminate"`. `className` goes on the square and every other
  prop on the input. The item no longer needs `radix-ui`.

### 0.1.6 - 2026-12-30

- `table`'s box is a Tab stop only when there is something to scroll. It starts
  as one in the server's HTML and stops being one once the whole table is
  measured to fit. The item is now a client component.

### 0.1.5 - 2026-12-30

- `field` shows "(required)" after the label when its control has the
  `required` prop. Screen readers don't hear it twice: the word is hidden from
  them, and the control announces its own state.

### 0.1.4 - 2026-12-30

- Re-sync the change guards test from clankers, which no longer needs a type
  cast. No registry item changes.

### 0.1.3 - 2026-12-29

- README: what installing into an existing app needed.
- `DetailPanel`: the bottom sheet tells screen readers it is modal.
- Add `npm run check:browser`: Tab order, focus rings, names and states, the
  sheet's focus trap, reduced motion and forced colors, in a real browser.
- `Input`, `NativeSelect`, `Table`, `Textarea`: the MIT notice stays in the
  file when `shadcn add` installs it. Copies from `v0.1.1` lack the notice.

### 0.1.2 - 2026-12-29

- `DetailPanel`: the bottom sheet slides in over 180ms, with no motion under
  reduced motion.
- `DetailPanel`: focus stays in the panel when a widening window turns the
  sheet into the side panel.
- `LevelMark`: the circle is 11px, not 9px, so every mark is wider than the one
  before.
- `filter-bar` is typed as a block, as the spec and glossary call it.

### 0.1.1 - 2026-12-29

- `AppHeader`: `links` is optional, and without links there is no `<nav>`.
- `Button`: `aria-disabled="true"` looks disabled and keeps keyboard focus.
- Say how to mark a pending button, and when `add` needs `-y` or `-y -o`.

### 2026-12-29

- Add the plan for restyling the three apps (`docs/rollout.md`).

### 0.1.0 - 2026-12-29

- Add the design spec.
- Add the theme, fonts, form controls, display components, layout blocks and
  color mode toggle.
- Add ESLint, Prettier, knip, markdownlint and git hooks.
- Add CodeQL, Scorecard, Dependabot, test guards, coverage thresholds, issue
  and pull request templates and review instructions.
- Add CI and the development dependencies. The version stays 0.1.0 until it is
  tagged.

## License

[MIT](LICENSE). Some components are adapted from
[shadcn/ui](https://github.com/shadcn-ui/ui), also MIT.
