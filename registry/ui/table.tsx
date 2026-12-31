'use client';

import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

// Adapted from shadcn/ui (https://github.com/shadcn-ui/ui), MIT License:
//
// Copyright (c) 2023 shadcn
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

/**
 * `label` names the scrolling box. The box is a Tab stop, so keyboard users can
 * scroll it, until it's measured and the whole table fits. It's measured again
 * when the box or the table changes size, not when a cell overflows without that.
 */
function Table({ className, label, ...props }: ComponentProps<'table'> & { label: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      // Losing its Tab stop would drop the focus: wait for the blur.
      if (box === (box.getRootNode() as Document | ShadowRoot).activeElement) return;
      setFits(
        box.clientWidth > 0 && // Nothing can be measured while it's hidden.
          box.scrollWidth <= box.clientWidth &&
          box.scrollHeight <= box.clientHeight,
      );
    };
    const observer = new ResizeObserver(measure);
    for (const element of [box, ...box.children]) observer.observe(element);
    box.addEventListener('blur', measure);
    return () => {
      observer.disconnect();
      box.removeEventListener('blur', measure);
    };
  }, []);

  return (
    <div
      ref={boxRef}
      data-slot="table-container"
      role="region"
      aria-label={label}
      tabIndex={fits ? undefined : 0}
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        className={cn('w-full border-collapse text-base wrap-break-word', className)}
        {...props}
      />
    </div>
  );
}

function TableCaption({ className, ...props }: ComponentProps<'caption'>) {
  return (
    <caption className={cn('py-2 text-left text-xs text-muted-foreground', className)} {...props} />
  );
}

function TableHeader(props: ComponentProps<'thead'>) {
  return <thead {...props} />;
}

function TableBody(props: ComponentProps<'tbody'>) {
  return <tbody {...props} />;
}

function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      className={cn(
        'border-b border-border transition-colors duration-fast hover:bg-accent',
        className,
      )}
      {...props}
    />
  );
}

function TableHead({
  className,
  numeric,
  scope = 'col',
  ...props
}: ComponentProps<'th'> & { numeric?: boolean }) {
  return (
    <th
      scope={scope}
      className={cn(
        'px-3 py-2 text-left align-bottom text-xs font-medium text-muted-foreground',
        numeric && 'text-right',
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, numeric, ...props }: ComponentProps<'td'> & { numeric?: boolean }) {
  return (
    <td
      className={cn(
        'px-3 py-2 align-top wrap-break-word',
        numeric && 'text-right whitespace-nowrap tabular-nums',
        className,
      )}
      {...props}
    />
  );
}

export { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow };
