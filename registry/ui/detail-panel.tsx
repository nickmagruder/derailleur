'use client';

import { Dialog } from 'radix-ui';
import { type ReactNode, useLayoutEffect, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// The same value as Tailwind's `md`, so the script and the classes agree at any font size.
const WIDE = '(min-width: 48rem)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/**
 * Beside the content from the `md` breakpoint; a modal sheet from the bottom
 * below it. Crossing the breakpoint while open remounts the children.
 * `className` applies to both layouts.
 */
function DetailPanel({
  label,
  open,
  onClose,
  children,
  className,
}: {
  label: string;
  open: boolean;
  onClose(): void;
  children: ReactNode;
  className?: string;
}) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );

  // No trigger element is passed in, so remember what had focus and give it back.
  useLayoutEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    return () => {
      // Leave focus alone if the person has already moved it somewhere else.
      if (document.activeElement === document.body) opener?.focus();
    };
  }, [open]);

  if (!open) return null;

  const close = (
    <Button variant="ghost" onClick={onClose}>
      Close
    </Button>
  );

  if (wide) {
    return (
      <aside
        data-slot="detail-panel"
        aria-label={label}
        className={cn(
          'hidden min-w-0 rounded-lg border border-border bg-card p-4 wrap-anywhere md:block',
          className,
        )}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="min-w-0 text-lg font-semibold">{label}</h2>
          {close}
        </div>
        {children}
      </aside>
    );
  }

  return (
    <Dialog.Root open onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          data-slot="detail-panel"
          aria-describedby={undefined}
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-lg border-t border-border bg-popover p-4 wrap-anywhere text-popover-foreground',
            className,
          )}
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <Dialog.Title className="min-w-0 text-lg font-semibold">{label}</Dialog.Title>
            {close}
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { DetailPanel };
