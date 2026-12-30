import { readFileSync } from 'node:fs';
import registry from '../registry.json';

interface Item {
  name: string;
  type: string;
  font?: Record<string, unknown>;
  cssVars?: Record<string, Record<string, string>>;
  registryDependencies?: string[];
  files?: { path: string }[];
}
const items = registry.items as unknown as Item[];
const item = (name: string) => items.find((entry) => entry.name === name);

const SAME_REPO = /^nickmagruder\/derailleur\/([a-z0-9-]+)#(.+)$/;
const dependencies = items.flatMap((entry) => entry.registryDependencies ?? []);

describe('fonts', () => {
  it('font items name their variable, import and package', () => {
    expect(item('font-plex-sans')?.font).toMatchObject({
      variable: '--font-sans',
      import: 'IBM_Plex_Sans',
      weight: ['400', '500', '600'],
      dependency: '@fontsource-variable/ibm-plex-sans',
      family: "'IBM Plex Sans Variable', sans-serif",
      provider: 'google',
      subsets: ['latin'],
    });
    expect(item('font-plex-mono')?.font).toMatchObject({
      variable: '--font-mono',
      import: 'IBM_Plex_Mono',
      weight: ['400'],
      dependency: '@fontsource/ibm-plex-mono',
      provider: 'google',
      subsets: ['latin'],
    });
  });

  it('mono does not target the whole page', () => {
    expect(item('font-plex-mono')?.font?.selector).toBe('code, kbd, samp, pre');
  });
});

describe('registry dependencies', () => {
  it('every same-repo dependency names an item and pins a ref', () => {
    expect(dependencies.length).toBeGreaterThan(0);
    for (const dependency of dependencies) {
      const match = SAME_REPO.exec(dependency);
      expect(match, dependency).not.toBeNull();
      expect(item(match![1]), dependency).toBeDefined();
    }
  });

  it('all same-repo refs agree', () => {
    const refs = new Set(dependencies.map((dependency) => SAME_REPO.exec(dependency)?.[2]));
    expect(refs.size).toBe(1);
  });
});

it('no file starts with a comment, because `shadcn add` drops it', () => {
  const paths = items.flatMap((entry) => entry.files ?? []).map((file) => file.path);
  expect(paths.length).toBeGreaterThan(0);
  const dropped = paths.filter((path) => /^\s*\/[/*]/.test(readFileSync(path, 'utf8')));
  expect(dropped).toEqual([]);
});

it('the layout pieces the spec calls blocks are typed as blocks', () => {
  const blocks = items.filter((entry) => entry.type === 'registry:block');
  expect(blocks.map((entry) => entry.name)).toEqual(['filter-bar', 'app-header', 'detail-panel']);
});

describe('playground', () => {
  it('variables match registry.json', () => {
    const css = readFileSync('playground/styles.css', 'utf8').replace(/\r\n/g, '\n');
    const declared = (selector: string) => {
      const body = css.split(`\n${selector} {\n`)[1].split('\n}')[0];
      return Object.fromEntries(
        [...body.matchAll(/--([\w-]+): ([^;]+);/g)].map((match) => [match[1], match[2]]),
      );
    };
    const vars = item('theme')!.cssVars!;
    expect(declared(':root')).toEqual(vars.light);
    expect(declared('.dark')).toEqual(vars.dark);
    const inline = declared('@theme inline');
    for (const name of Object.keys(vars.dark))
      expect(inline[`color-${name}`]).toBe(`var(--${name})`);
    expect(inline).toMatchObject(vars.theme);
  });
});
