import { StrictMode, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { AppHeader } from '@/components/ui/app-header';
import { ColorModeToggle } from '@/components/ui/color-mode-toggle';
import { DetailPanel } from '@/components/ui/detail-panel';
import { FilterBar } from '@/components/ui/filter-bar';
import { colorModeScript } from '@/lib/color-mode';
import { violations } from './axe';

const realMatchMedia = window.matchMedia;

function matching(...queries: string[]) {
  window.matchMedia = (query: string) =>
    ({
      matches: queries.includes(query),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
}

const DARK = '(prefers-color-scheme: dark)';
const WIDE = '(min-width: 48rem)';
const isDark = () => document.documentElement.classList.contains('dark');

afterEach(() => {
  window.matchMedia = realMatchMedia;
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

const links = [
  { label: 'Rides', href: '/rides', current: true },
  { label: 'About', href: '/about' },
];

it('header renders links inside a nav and marks the current one', () => {
  render(<AppHeader brand="Demo" links={links} />);
  const nav = screen.getByRole('navigation', { name: 'Main' });
  expect(nav.querySelectorAll('a')).toHaveLength(2);
  expect(screen.getByRole('link', { name: 'Rides' }).getAttribute('aria-current')).toBe('page');
  expect(screen.getByRole('link', { name: 'About' }).hasAttribute('aria-current')).toBe(false);
});

it('AppHeader without links has no Main navigation', () => {
  render(<AppHeader brand="ESRI Exporter" />);
  expect(screen.queryByRole('navigation')).toBeNull();
});

it('toggle follows the system when nothing is stored', () => {
  matching(DARK);
  render(<ColorModeToggle />);
  expect(isDark()).toBe(true);
  expect(screen.getByRole('button', { name: 'Color mode: System' })).toBeTruthy();
});

it('toggle cycles light, dark, system and remembers the choice', () => {
  render(<ColorModeToggle storageKey="mode" />);
  const button = screen.getByRole('button');
  fireEvent.click(button);
  expect([button.textContent, isDark(), localStorage.getItem('mode')]).toEqual([
    'Light',
    false,
    'light',
  ]);
  fireEvent.click(button);
  expect([button.textContent, isDark(), localStorage.getItem('mode')]).toEqual([
    'Dark',
    true,
    'dark',
  ]);
  fireEvent.click(button);
  expect([button.textContent, localStorage.getItem('mode')]).toEqual(['System', null]);
});

it('toggle survives blocked storage', () => {
  const blocked = () => {
    throw new Error('blocked');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
  render(<ColorModeToggle />);
  const button = screen.getByRole('button');
  fireEvent.click(button);
  fireEvent.click(button);
  expect(isDark()).toBe(true);
});

it('head script sets dark before React', () => {
  localStorage.setItem('mode', 'dark');
  new Function(colorModeScript('mode'))();
  expect(isDark()).toBe(true);
  localStorage.setItem('mode', 'light');
  matching(DARK);
  new Function(colorModeScript('mode'))();
  expect(isDark()).toBe(false);
});

it('head script does not throw when storage is blocked', () => {
  matching(DARK);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(() => new Function(colorModeScript())()).not.toThrow();
  expect(isDark()).toBe(true);
});

it('head script cannot close its script tag', () => {
  expect(colorModeScript('</script>')).not.toContain('</script>');
});

it('filter bar is a named group', () => {
  render(<FilterBar label="Ride filters">x</FilterBar>);
  expect(screen.getByRole('group', { name: 'Ride filters' })).toBeTruthy();
});

it('narrow panel is a dialog that closes on Escape', () => {
  const onClose = vi.fn();
  render(
    <DetailPanel label="Ride details" open onClose={onClose}>
      Lake loop
    </DetailPanel>,
  );
  fireEvent.keyDown(screen.getByRole('dialog', { name: 'Ride details' }), { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('wide panel is an aside with a close button', () => {
  matching(WIDE);
  const onClose = vi.fn();
  render(
    <DetailPanel label="Ride details" open onClose={onClose}>
      Lake loop
    </DetailPanel>,
  );
  expect(screen.getByRole('complementary', { name: 'Ride details' })).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

function Opener() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <DetailPanel label="Ride details" open={open} onClose={() => setOpen(false)}>
        Lake loop
      </DetailPanel>
    </>
  );
}

it.each([
  ['wide', [WIDE]],
  ['narrow', []],
])('closing the %s panel returns focus to the opener', async (_, queries) => {
  matching(...queries);
  render(
    <StrictMode>
      <Opener />
    </StrictMode>,
  );
  const opener = screen.getByRole('button', { name: 'Open' });
  opener.focus();
  fireEvent.click(opener);
  const close = screen.getByRole('button', { name: 'Close' });
  close.focus();
  fireEvent.click(close);
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(document.activeElement).toBe(opener);
});

it('closed panel renders nothing', () => {
  matching(WIDE);
  const { container } = render(
    <DetailPanel label="Ride details" open={false} onClose={() => {}}>
      Lake loop
    </DetailPanel>,
  );
  expect(container.textContent).toBe('');
});

it('blocks have no axe violations', async () => {
  matching(WIDE);
  const { container } = render(
    <>
      <AppHeader brand="Demo" links={links}>
        <ColorModeToggle />
      </AppHeader>
      <FilterBar label="Ride filters">x</FilterBar>
      <DetailPanel label="Ride details" open onClose={() => {}}>
        Lake loop
      </DetailPanel>
    </>,
  );
  expect(await violations(container)).toEqual([]);
});
