// Points every same-repo dependency in registry.json at one ref.
// Usage: node scripts/set-registry-ref.mjs <tag or branch>
import { readFileSync, writeFileSync } from 'node:fs';

const ref = process.argv[2];
if (!ref || !/^[\w./-]+$/.test(ref)) {
  console.error('Usage: node scripts/set-registry-ref.mjs <tag or branch>');
  process.exit(1);
}

const file = new URL('../registry.json', import.meta.url);
const before = readFileSync(file, 'utf8');
const after = before.replace(/("nickmagruder\/derailleur\/[a-z0-9-]+)(#[^"]*)?"/g, `$1#${ref}"`);
writeFileSync(file, after);
console.log(`Same-repo dependencies now point at ${ref}.`);
