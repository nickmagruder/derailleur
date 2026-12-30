---
applyTo: 'registry/lib/**,registry.json,.github/workflows/**,scripts/**'
---

# Security-sensitive files

- `colorModeScript` output is injected as an inline script: any value put into
  it is escaped so it cannot close the `<script>` element or run as code.
- `registry.json` decides what an install writes into someone's app: check
  every new dependency, file target and registry dependency.
- Workflows pin actions by commit SHA, ask for the fewest permissions, and
  never run pull request code with a write token or a secret.
- Scripts never print or store a token.
