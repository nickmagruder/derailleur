import { render, screen } from '@testing-library/react';
import { Card } from '@/components/ui/card';
import { LevelMark } from '@/components/ui/level-mark';
import { StatusMessage } from '@/components/ui/status-message';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tag } from '@/components/ui/tag';
import { toLevel } from '@/lib/level';
import { violations } from './axe';

const table = (
  <Table label="Recent rides">
    <TableCaption>Recent rides</TableCaption>
    <TableHeader>
      <TableRow>
        <TableHead>Route</TableHead>
        <TableHead numeric>Miles</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <TableCell>Lake loop</TableCell>
        <TableCell numeric>24</TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

it('table scrolls inside its own focusable, named box', () => {
  render(table);
  const box = screen.getByRole('region', { name: 'Recent rides' });
  expect(box.className).toContain('overflow-x-auto');
  expect(box.getAttribute('tabindex')).toBe('0');
  expect(box.firstElementChild?.tagName).toBe('TABLE');
});

it('table headers are column headers and numbers align right', () => {
  render(table);
  const header = screen.getByRole('columnheader', { name: 'Miles' });
  expect(header.getAttribute('scope')).toBe('col');
  expect(header.className).toContain('text-right');
  expect(screen.getByRole('cell', { name: '24' }).className).toContain('tabular-nums');
});

it('status message is a status, and an alert for errors', () => {
  render(
    <>
      <StatusMessage>Loading</StatusMessage>
      <StatusMessage tone="success">Saved</StatusMessage>
      <StatusMessage tone="error">Could not save</StatusMessage>
    </>,
  );
  expect(screen.getAllByRole('status')).toHaveLength(2);
  expect(screen.getByRole('alert').textContent).toBe('Could not save');
});

it.each([4, -1, 1.5, '3', null, undefined, Number.NaN])('toLevel maps %j to 0', (value) => {
  expect(toLevel(value)).toBe(0);
});

it.each([0, 1, 2, 3])('toLevel keeps %i', (value) => {
  expect(toLevel(value)).toBe(value);
});

it('level mark always has a name', () => {
  render(<LevelMark level={2} label="Moderate" showLabel={false} />);
  expect(screen.getByRole('img', { name: 'Moderate' })).toBeTruthy();
});

it("level mark out of range keeps the app's label", () => {
  const { container } = render(<LevelMark level={9} label="Not recorded" />);
  expect(screen.getByText('Not recorded')).toBeTruthy();
  expect(container.querySelector('[data-shape]')?.getAttribute('data-shape')).toBe('ring');
});

it('each level has its own shape', () => {
  const { container } = render(
    <>
      {[0, 1, 2, 3].map((level) => (
        <LevelMark key={level} level={level} label={`Step ${level}`} />
      ))}
    </>,
  );
  const shapes = [...container.querySelectorAll('[data-shape]')].map((mark) =>
    mark.getAttribute('data-shape'),
  );
  expect(shapes).toEqual(['ring', 'circle', 'square', 'diamond']);
});

it('each level mark is wider than the one before', () => {
  const { container } = render(
    <>
      {[0, 1, 2, 3].map((level) => (
        <LevelMark key={level} level={level} label={`Step ${level}`} />
      ))}
    </>,
  );
  const widths = [...container.querySelectorAll('[data-shape]')].map((mark) => {
    const [, pixels, step] = /(?:^| )size-(?:\[(\d+)px\]|(\d+))(?: |$)/.exec(mark.className) ?? [];
    const side = pixels ? Number(pixels) : Number(step) * 4;
    return mark.className.includes('rotate-45') ? side * Math.SQRT2 : side;
  });
  expect(widths).toHaveLength(4);
  for (let level = 1; level < 4; level++) expect(widths[level]).toBeGreaterThan(widths[level - 1]);
});

it('display components have no axe violations', async () => {
  const { container } = render(
    <>
      <Card>
        {table}
        <Tag>Gravel</Tag>
      </Card>
      <StatusMessage tone="error">Could not save</StatusMessage>
      <LevelMark level={3} label="High" />
      <LevelMark level={1} label="Low" showLabel={false} />
    </>,
  );
  expect(await violations(container)).toEqual([]);
});
