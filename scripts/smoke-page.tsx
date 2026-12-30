import { useState } from 'react';
import { AppHeader } from '@/components/ui/app-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ColorModeToggle } from '@/components/ui/color-mode-toggle';
import { DetailPanel } from '@/components/ui/detail-panel';
import { Field } from '@/components/ui/field';
import { FilterBar } from '@/components/ui/filter-bar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LevelMark } from '@/components/ui/level-mark';
import { NativeSelect } from '@/components/ui/native-select';
import { StatusMessage } from '@/components/ui/status-message';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tag } from '@/components/ui/tag';
import { Textarea } from '@/components/ui/textarea';

const long = 'unbrokenunbrokenunbrokenunbrokenunbrokenunbrokenunbrokenunbrokenunbroken';

export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <AppHeader brand="Smoke" links={[{ label: 'Home', href: '/', current: true }]}>
        <ColorModeToggle />
      </AppHeader>
      <main className="flex flex-col gap-4 p-4 sm:p-8">
        <FilterBar label="Filters">
          <Field label="Name">
            <Input />
          </Field>
          <Field label="Status">
            <NativeSelect>
              <option>Open</option>
            </NativeSelect>
          </Field>
        </FilterBar>
        <Field label="Notes" error="Required">
          <Textarea />
        </Field>
        <div className="flex min-h-8 items-center gap-2">
          <Checkbox id="done" />
          <Label htmlFor="done">Done</Label>
          <Switch id="live" />
          <Label htmlFor="live">Live</Label>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setOpen(true)}>Open details</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="destructive">Delete</Button>
        </div>
        <StatusMessage tone="success">Saved</StatusMessage>
        <div className="flex flex-wrap gap-4">
          {[0, 1, 2, 3].map((level) => (
            <LevelMark key={level} level={level} label={`Level ${level}`} />
          ))}
        </div>
        <Card>
          <Tag>{long}</Tag>
        </Card>
        <Table label="Rides">
          <TableHeader>
            <TableRow>
              <TableHead>Route</TableHead>
              <TableHead numeric>Miles</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>{long}</TableCell>
              <TableCell numeric>24</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <DetailPanel label="Details" open={open} onClose={() => setOpen(false)}>
          {long}
        </DetailPanel>
      </main>
    </>
  );
}
