# derailleur

A design language and component registry: quiet, dense and led by type, with
light and dark color modes. Built for React 19 and Tailwind v4, and delivered
as a
[shadcn registry](https://ui.shadcn.com/docs/registry).

**Version:** 0.1.0

## Status

The [design spec](docs/design-spec.md) is in draft. No components are
published yet.

## Fonts

The mono font installs at weight 400. In a Vite app, add 500 with:

```css
@import "@fontsource/ibm-plex-mono/500.css";
```

In a Next.js app, add `"500"` to the mono font's `weight` in the layout.

## Changelog

### 2026-12-29

- Add the design spec.
- Add the registry theme and IBM Plex font items, with tests, CI and their
  development dependencies. The version stays 0.1.0 until it is tagged.

## License

[MIT](LICENSE)
