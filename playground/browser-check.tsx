// The page `npm run check:browser` drives: every component, in the states a
// keyboard or screen reader user meets.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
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
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tag } from '@/components/ui/tag';
import { Textarea } from '@/components/ui/textarea';
import './styles.css';

function App() {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <>
      <AppHeader
        brand="Rides"
        links={[
          { label: 'Home', href: '#home', current: true },
          { label: 'Routes', href: '#routes' },
        ]}
      >
        <ColorModeToggle />
      </AppHeader>
      <main className="flex flex-col gap-4 p-4">
        <h1 className="text-xl">Browser check</h1>
        <FilterBar label="Filters">
          <Field label="Name" hint="First and last" error={failed ? 'Enter a name' : undefined}>
            <Input required />
          </Field>
          <Field label="State">
            <NativeSelect>
              <option>Open</option>
              <option>Closed</option>
            </NativeSelect>
          </Field>
          <Field label="Locked">
            <Input disabled />
          </Field>
        </FilterBar>
        <Field label="Notes">
          <Textarea />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Checkbox id="done" />
          <Label htmlFor="done">Done</Label>
          <Checkbox id="some" indeterminate />
          <Label htmlFor="some">Some</Label>
          <Checkbox id="paid" defaultChecked />
          <Label htmlFor="paid">Paid</Label>
          <Checkbox id="agree" aria-invalid />
          <Label htmlFor="agree">Agree</Label>
          <Checkbox id="closed" disabled defaultChecked />
          <Label htmlFor="closed">Closed</Label>
          <Switch id="live" />
          <Label htmlFor="live">Live</Label>
          <Switch id="alerts" defaultChecked />
          <Label htmlFor="alerts">Alerts</Label>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setOpen(true)}>Open details</Button>
          <Button variant="ghost" onClick={() => setFailed(true)}>
            Save
          </Button>
          <Button aria-disabled>Saving</Button>
        </div>
        <StatusMessage tone={failed ? 'error' : 'info'}>
          {failed ? 'Not saved' : 'Ready'}
        </StatusMessage>
        <div className="flex flex-wrap gap-3">
          {['None', 'Low', 'Medium', 'High'].map((label, level) => (
            <LevelMark key={label} level={level} label={label} showLabel={false} />
          ))}
        </div>
        <Card>
          <Tag>Gravel</Tag>
        </Card>
        <Table label="Routes">
          <TableCaption>This week</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Route</TableHead>
              <TableHead numeric>Miles</TableHead>
              <TableHead>Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>BurkeGilmanTrailAndLakeLoop</TableCell>
              <TableCell numeric>24</TableCell>
              <TableCell>ResurfacedNearTheUniversity</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <DetailPanel label="Ride details" open={open} onClose={() => setOpen(false)}>
          <Field label="Title">
            <Input />
          </Field>
          <div className="h-[900px]" />
        </DetailPanel>
      </main>
    </>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('browser-check.html has no #root');
createRoot(root).render(<App />);
