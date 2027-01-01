import { StrictMode, useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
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

/** A window that can be resized across the breakpoint while a test runs. */
function resizable(startsWide: boolean) {
  let wide = startsWide;
  const listeners = new Set<() => void>();
  window.matchMedia = (query: string) =>
    ({
      get matches() {
        return query === WIDE && wide;
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }) as unknown as MediaQueryList;
  return async (next: boolean) => {
    wide = next;
    await act(async () => {
      listeners.forEach((listener) => listener());
      // Radix gives focus back in a timeout.
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  };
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

it('narrow panel says it is modal', () => {
  render(
    <DetailPanel label="Ride" open onClose={() => {}}>
      Body
    </DetailPanel>,
  );
  expect(screen.getByRole('dialog', { name: 'Ride' }).getAttribute('aria-modal')).toBe('true');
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

it.each([
  ['sheet becomes the side panel', false],
  ['side panel becomes the sheet', true],
])('focus stays in the panel when the %s', async (_, startsWide) => {
  const resize = resizable(startsWide);
  render(
    <StrictMode>
      <Opener />
    </StrictMode>,
  );
  const opener = screen.getByRole('button', { name: 'Open' });
  opener.focus();
  fireEvent.click(opener);
  screen.getByRole('button', { name: 'Close' }).focus();

  await resize(!startsWide);
  const close = screen.getByRole('button', { name: 'Close' });
  expect(document.activeElement).toBe(close);

  fireEvent.click(close);
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open' }));
});

it('opening the side panel leaves focus on the opener', () => {
  matching(WIDE);
  render(
    <StrictMode>
      <Opener />
    </StrictMode>,
  );
  const opener = screen.getByRole('button', { name: 'Open' });
  opener.focus();
  fireEvent.click(opener);
  expect(document.activeElement).toBe(opener);
});

it('the sheet slides in and its overlay fades in, at the slow duration', () => {
  render(
    <DetailPanel label="Ride details" open onClose={() => {}}>
      Lake loop
    </DetailPanel>,
  );
  const sheet = screen.getByRole('dialog');
  expect(sheet.className.split(' ')).toEqual(
    expect.arrayContaining(['duration-slow', 'ease-out', 'starting:translate-y-full']),
  );
  const overlay = document.querySelector('[data-slot="detail-panel-overlay"]');
  expect(overlay?.className.split(' ')).toEqual(
    expect.arrayContaining(['duration-slow', 'ease-out', 'starting:opacity-0']),
  );
  for (const element of [sheet, overlay])
    expect(element?.className).toContain('motion-reduce:transition-none');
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

it('the sheet closes on a press on its overlay, not on a toast', async () => {
  // Radix starts listening a tick after the sheet opens, and acts on the click.
  const tick = () => act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  const press = async (element: Element) => {
    fireEvent.pointerDown(element);
    fireEvent.click(element);
    await tick();
  };
  const toast = document.body.appendChild(document.createElement('button'));
  const onClose = vi.fn();
  render(
    <DetailPanel label="Ride details" open onClose={onClose}>
      Lake loop
    </DetailPanel>,
  );
  await tick();

  await press(toast);
  expect(onClose).not.toHaveBeenCalled();
  await press(document.querySelector('[data-slot="detail-panel-overlay"]')!);
  expect(onClose).toHaveBeenCalledTimes(1);
  toast.remove();
});

it.each([
  ['system', 'light'],
  ['light', 'dark'],
  ['dark', 'system'],
] as const)('controlled: click asks for the next mode after %s', (mode, asked) => {
  const onModeChange = vi.fn();
  render(<ColorModeToggle mode={mode} onModeChange={onModeChange} />);
  fireEvent.click(screen.getByRole('button'));
  expect(onModeChange.mock.calls).toEqual([[asked]]);
});

it('controlled: leaves storage and the page alone', () => {
  matching(DARK);
  render(<ColorModeToggle mode="system" onModeChange={() => {}} />);
  expect(isDark()).toBe(false);
  fireEvent.click(screen.getByRole('button'));
  expect(localStorage.length).toBe(0);
  expect(isDark()).toBe(false);
});

it('controlled: shows the mode it is given', () => {
  const onModeChange = () => {};
  const { rerender } = render(<ColorModeToggle mode={null} onModeChange={onModeChange} />);
  expect(screen.getByRole('button', { name: 'Color mode: System' })).toBeTruthy();
  rerender(<ColorModeToggle mode="dark" onModeChange={onModeChange} />);
  expect(screen.getByRole('button', { name: 'Color mode: Dark' })).toBeTruthy();
});
