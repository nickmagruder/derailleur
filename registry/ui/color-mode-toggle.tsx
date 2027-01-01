'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

type Mode = 'light' | 'dark' | 'system';

const next: Record<Mode, Mode> = { system: 'light', light: 'dark', dark: 'system' };
const names: Record<Mode, string> = { system: 'System', light: 'Light', dark: 'Dark' };

function read(storageKey: string): Mode {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
}

function store(storageKey: string, mode: Mode) {
  try {
    if (mode === 'system') localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, mode);
  } catch {
    // Blocked storage: the choice lasts until the page is left.
  }
}

type ColorModeToggleProps = { className?: string } & (
  | { storageKey?: string; mode?: undefined; onModeChange?: undefined }
  | { mode: Mode | null; onModeChange(mode: Mode): void; storageKey?: undefined }
);

/**
 * Cycles light, dark and system, and sets `.dark` on <html>. With `mode` and
 * `onModeChange`, the app owns the choice and the toggle only shows it and asks
 * for the next one. A `null` mode means "not known yet".
 */
function ColorModeToggle({
  storageKey = 'color-mode',
  className,
  mode: given,
  onModeChange,
}: ColorModeToggleProps) {
  const controlled = given !== undefined;
  const [mode, setMode] = useState<Mode | null>(null);

  // Storage only exists in the browser, so reading it during render would break hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMode(read(storageKey)), [storageKey]);

  useEffect(() => {
    if (controlled || !mode) return;
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () =>
      document.documentElement.classList.toggle(
        'dark',
        mode === 'dark' || (mode === 'system' && system.matches),
      );
    apply();
    system.addEventListener('change', apply);
    return () => system.removeEventListener('change', apply);
  }, [controlled, mode]);

  const current = (controlled ? given : mode) ?? 'system';

  return (
    <Button
      variant="ghost"
      className={className}
      aria-label={`Color mode: ${names[current]}`}
      onClick={() => {
        if (onModeChange) return onModeChange(next[current]);
        store(storageKey, next[current]);
        setMode(next[current]);
      }}
    >
      {names[current]}
    </Button>
  );
}

export { ColorModeToggle };
