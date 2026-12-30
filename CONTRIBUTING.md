# Contributing

Issues are welcome. This is a personal design system, so open an issue before
a pull request. A change to a token or rule updates
[the design spec](docs/design-spec.md) in the same pull request.

## Setup

Use the Node version in `.nvmrc`. `npm ci` installs the dependencies and the
git hooks. The pre-commit hook lints and formats staged files and scans them
with [gitleaks](https://github.com/gitleaks/gitleaks), which must be installed.

`npm run check` runs everything CI checks that can run locally.

CI fails a change that weakens tests (`.only`, `.skip`, deleted assertions) or
adds a suppression such as `eslint-disable`. If the change really needs it, add
a `Test-guard: <reason>` line to a commit message.

## Code standards

- TypeScript, strict. ESLint runs with no warnings allowed.
- Do not disable a lint rule or skip a test without a comment saying why.
- Components meet WCAG 2.1 AA: keyboard support, visible focus, names for
  assistive technology, AA contrast in light and dark, reduced motion.
- New behaviour has a test. Tests assert what a user can see or do.
- Prettier formats everything; do not argue with it in review.

## Commits and pull requests

- Summary line: imperative ("Add", not "Added"), capitalised, 72 characters or
  fewer, no period. Then a blank line before any body.
- One change per pull request, linked to its issue.
- Pull requests are squash-merged after the `check` job passes.
