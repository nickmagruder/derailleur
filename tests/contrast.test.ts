import registry from '../registry.json';

type Tokens = Record<string, string>;
const theme = (registry.items as { name: string; cssVars?: Record<string, Tokens> }[]).find(
  (item) => item.name === 'theme',
);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = [
  ['foreground', 'background'],
  ['foreground', 'card'],
  ['foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['muted-foreground', 'muted'],
  ['primary', 'background'],
  ['primary', 'card'],
  ['primary', 'muted'],
  ['primary-foreground', 'primary'],
  ['destructive', 'background'],
  ['destructive', 'card'],
  ['destructive', 'muted'],
  ['destructive-foreground', 'destructive'],
] as const;
const UI = [
  ['input', 'background'],
  ['input', 'card'],
  ['input', 'muted'],
  ['ring', 'background'],
  ['ring', 'card'],
  ['ring', 'muted'],
] as const;
const TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'destructive-foreground',
  'border',
  'input',
  'ring',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'level-none',
  'level-1',
  'level-2',
  'level-3',
  'seq-1',
  'seq-2',
  'seq-3',
  'seq-4',
];
// The data colors docs/design-spec.md lists as below 3:1, by the surface they miss it on.
const BELOW_3 = {
  light: {
    background: ['chart-2', 'chart-3', 'chart-4', 'chart-5', 'level-1', 'seq-1'],
    card: ['chart-2', 'chart-3', 'chart-4', 'chart-5', 'level-1', 'seq-1'],
    muted: ['chart-2', 'chart-3', 'chart-4', 'chart-5', 'level-1', 'seq-1'],
  },
  dark: { background: [], card: ['level-1'], muted: ['level-1', 'seq-1'] },
};

describe.each(['light', 'dark'] as const)('%s', (mode) => {
  const t: Tokens = theme?.cssVars?.[mode] ?? {};

  it('defines every token', () => {
    const expected = mode === 'light' ? [...TOKENS, 'radius'] : TOKENS;
    expect(Object.keys(t).sort()).toEqual([...expected].sort());
  });

  it.each(TEXT)('%s on %s reaches 4.5:1', (a, b) => {
    expect(ratio(t[a], t[b])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(UI)('%s on %s reaches 3:1', (a, b) => {
    expect(ratio(t[a], t[b])).toBeGreaterThanOrEqual(3);
  });

  it.each(['background', 'card', 'muted'] as const)(
    'data colors below 3:1 on %s are the ones the spec lists',
    (surface) => {
      const below = TOKENS.filter((n) => /^(chart|level|seq)/.test(n)).filter(
        (n) => ratio(t[n], t[surface]) < 3,
      );
      expect(below.sort()).toEqual([...BELOW_3[mode][surface]].sort());
    },
  );
});
