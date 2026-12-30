# Review instructions for derailleur

derailleur is a public shadcn registry: a theme and React components that other
apps install straight from this repository, so a mistake ships to every app
that installs it.

Project context: `AGENTS.md`. Coding standards: `CONTRIBUTING.md`. Design:
`docs/design-spec.md`.

## Reviewing pull requests

Use the `code-review` skill in `.github/skills/code-review/`. Review in this
order and rank findings most severe first:

1. **Correctness:** logic bugs, edge cases (long, empty or missing content,
   narrow screens, server rendering), broken contracts with consumers.
2. **Accessibility:** WCAG 2.1 AA: keyboard, focus, names and roles, contrast
   in light and dark, reduced motion.
3. **Security:** see `.github/instructions/security.instructions.md`.
4. **Installability:** every import in an item is in its `registry.json`
   dependencies, and works in Next.js and Vite.
5. **Tests:** new behaviour is covered and tests assert what a user can see.
6. **Docs:** README changelog entry; the design spec updated when a token or
   rule changes.

For each finding give the file and line, the problem, a concrete failure
scenario and a suggested fix. Skip style nits that Prettier, ESLint or
markdownlint already catch. If nothing significant turns up, say so.

## Rules the code must keep

- The repo is public: nothing private in files, issues or commit messages.
- Components use theme tokens, never hard-coded colors.
- Items depend on each other by the ref `scripts/set-registry-ref.mjs` sets.
