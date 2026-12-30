import { toLevel } from '@/lib/level';
import { cn } from '@/lib/utils';

// Shape and size carry the step, so it reads without color. Widths: 9, 11, 12, 16px.
const marks = [
  {
    shape: 'ring',
    box: 'size-[9px] rounded-full border-2 border-level-none outline-1 outline-foreground',
  },
  { shape: 'circle', box: 'size-[11px] rounded-full bg-level-1 outline-1 outline-foreground' },
  { shape: 'square', box: 'size-3 bg-level-2 outline-1 outline-foreground' },
  { shape: 'diamond', box: 'size-[11px] rotate-45 bg-level-3 outline-1 outline-foreground' },
] as const;

/** `label` is required: the app names its own levels. */
function LevelMark({
  level,
  label,
  showLabel = true,
  className,
}: {
  level: unknown;
  label: string;
  showLabel?: boolean;
  className?: string;
}) {
  const mark = marks[toLevel(level)];
  return (
    <span
      data-slot="level-mark"
      className={cn('inline-flex max-w-full min-w-0 items-center gap-2', className)}
    >
      <span
        {...(showLabel ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
        className="inline-flex size-[17px] shrink-0 items-center justify-center"
      >
        <span data-shape={mark.shape} className={cn('block', mark.box)} />
      </span>
      {showLabel && <span className="min-w-0 wrap-break-word">{label}</span>}
    </span>
  );
}

export { LevelMark };
