import { readFileSync, readdirSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { LevelMark } from '@/components/ui/level-mark';
import { Tag } from '@/components/ui/tag';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

it('table cells keep words whole, so a wide table scrolls instead', () => {
  render(
    <Table label="Rides">
      <TableBody>
        <TableRow>
          <TableCell>Lake loop</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  const classes = screen.getByRole('cell').className.split(' ');
  expect(classes).toContain('wrap-break-word');
  expect(classes).not.toContain('wrap-anywhere');
});

// Windows High Contrast drops backgrounds and box shadows; outlines and borders stay.
it.each([0, 1, 2, 3])('level %i is outlined, not drawn with a shadow', (level) => {
  const { container } = render(<LevelMark level={level} label="Level" />);
  const classes = container.querySelector('[data-shape]')!.className.split(' ');
  expect(classes).toContain('outline-1');
  expect(classes).not.toContain('ring-1');
});

it('switch thumb has a border that shows without its background', () => {
  render(<Switch aria-label="Live" />);
  const thumb = screen.getByRole('switch').firstElementChild!;
  expect(thumb.getAttribute('class')!.split(' ')).toContain('border-transparent');
});

it('files adapted from shadcn/ui carry its copyright notice', () => {
  const adapted = readdirSync('registry/ui')
    .map((name) => readFileSync(`registry/ui/${name}`, 'utf8'))
    .filter((source) => source.includes('Adapted from shadcn/ui'));
  expect(adapted.length).toBeGreaterThan(0);
  for (const source of adapted) expect(source).toContain('Copyright (c) 2023 shadcn');
});

it('a field error is announced when it appears', () => {
  render(
    <Field label="Date" error="Required">
      <Input />
    </Field>,
  );
  expect(screen.getByRole('alert').textContent).toBe('Required');
});

// "anywhere" shrinks a table column to one letter; "break-word" does not.
it('level labels and tags keep words whole in a table', () => {
  render(
    <>
      <LevelMark level={2} label="Moderate" />
      <Tag>Pedestrian</Tag>
    </>,
  );
  for (const element of [screen.getByText('Moderate'), screen.getByText('Pedestrian')]) {
    expect(element.className.split(' ')).toContain('wrap-break-word');
  }
});

it("table headers and captions do not inherit a card's wrapping", () => {
  render(
    <Table label="Rides">
      <TableBody>
        <TableRow>
          <TableCell>Lake loop</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  expect(screen.getByRole('table').className.split(' ')).toContain('wrap-break-word');
});

it('switch has a 44px tall target', () => {
  render(<Switch aria-label="Live" />);
  const classes = screen.getByRole('switch').className.split(' ');
  expect(classes).toEqual(
    expect.arrayContaining(['relative', 'after:absolute', 'after:-inset-y-[11px]']),
  );
});

it('adapted files carry the whole MIT permission notice', () => {
  for (const name of readdirSync('registry/ui')) {
    const source = readFileSync(`registry/ui/${name}`, 'utf8');
    if (!source.includes('Adapted from shadcn/ui')) continue;
    expect(source).toContain('Permission is hereby granted, free of charge');
    expect(source).toContain('THE SOFTWARE IS PROVIDED "AS IS"');
  }
});
