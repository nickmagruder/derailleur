# derailleur

> Design language and shadcn component registry for React 19 and Tailwind v4.

## Shared standards (clankers)

Check clankers first. Universal standards, skills and agents come from the
**clankers** repo (<https://github.com/nickmagruder/clankers>, local:
`~/.claude/clankers`) and load globally: git, PRs, AI review, issues and docs
follow `~/.claude/clankers/standards/` here as in every repo. Tools that don't
auto-load `global/AGENTS.md` must read `~/.claude/clankers/global/AGENTS.md`
and the relevant standard at session start before acting. This file holds only
facts specific to this project and doesn't restate or override those rules;
this project's only exceptions are the ones listed for it under "Exceptions to
clankers standards" in `~/.claude/clankers/registry/PROJECTS.md`.

## Stack

- **Frontend:** React 19, TypeScript, Tailwind v4, shadcn registry
- **Hosting/CI:** items install straight from this GitHub repo; GitHub Actions
  runs typecheck, lint, knip, markdownlint, format check, test guards, tests
  with coverage thresholds, registry validation, dependency review and gitleaks

## Commands

- `npm ci` first in every new worktree, or the git hooks don't run
- `npm run check`: every local check CI runs
- `npm run format`: apply Prettier

## Working rules

- This repo is public: nothing private in files, issues or commit messages.
- A token or rule change updates `docs/design-spec.md` in the same PR.

## Key files

- `README.md`: overview, version, changelog
- `docs/design-spec.md`: tokens, type, spacing, motion and component rules
- `docs/rollout.md`: how derailleur and the app restyles move together
- `GLOSSARY.md`: what component, block, theme and level mean here
- `registry.json`: the item list and theme values; `registry/`: component source
- `playground/`: local page for looking at components, and the page
  `scripts/check-browser.ts` drives to check keyboard and screen reader basics
- `tests/`: component, contrast and registry tests
- `.github/`: CI, scanning, Dependabot, templates and review instructions
- `scripts/change-guards.config.ts`: this repo's test guard settings; the other
  `change-guards` files are copies from clankers `templates/change-guards/`
- `scripts/`: fresh-app install test and release ref setter

## Memory

- Memory, rules and standards live in files, never in a tool's own store:
  don't save to or rely on Codex memories, Copilot Memory, Claude Code's
  auto-memory folder or any other in-app memory or sidecar. When a tool
  offers to remember something, write it to `memory/` instead.
- `memory/MEMORY.md`: this project's memory index, one line per memory; each
  memory is its own file with frontmatter `name`, `description` and `type`
  (clankers `global/AGENTS.md` "Memory"). `memory/local/` is gitignored, for
  facts that mustn't be committed. Read both indexes at the start of a
  session; `CLAUDE.md` imports them.
