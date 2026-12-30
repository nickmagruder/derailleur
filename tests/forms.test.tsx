import { render, screen } from '@testing-library/react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { violations } from './axe';

it('Field labels its control', () => {
  render(
    <Field label="Start date">
      <Input />
    </Field>,
  );
  expect(screen.getByLabelText('Start date').tagName).toBe('INPUT');
});

it("Field keeps a control's own id", () => {
  render(
    <Field label="Start date">
      <Input id="start" />
    </Field>,
  );
  expect(screen.getByLabelText('Start date').id).toBe('start');
});

it('Field announces its error and hint', () => {
  render(
    <Field label="Start date" hint="Local time" error="Required">
      <Input />
    </Field>,
  );
  const input = screen.getByLabelText('Start date');
  expect(input.getAttribute('aria-invalid')).toBe('true');
  const described = (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent);
  expect(described).toEqual(['Local time', 'Required']);
});

it('Field without an error is not marked invalid', () => {
  render(
    <Field label="Name">
      <Input />
    </Field>,
  );
  const input = screen.getByLabelText('Name');
  expect(input.hasAttribute('aria-invalid')).toBe(false);
  expect(input.hasAttribute('aria-describedby')).toBe(false);
});

it('Field shows "(required)" for a required control without changing its name', () => {
  render(
    <Field label="Name">
      <Input required />
    </Field>,
  );
  // An exact name: the word is for the eye, and the control announces its own state.
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' });
  expect(input.required).toBe(true);
  const word = screen.getByText('(required)');
  expect(word.getAttribute('aria-hidden')).toBe('true');
  expect(word.closest('label')?.textContent).toBe('Name (required)');
});

it('Field shows no "(required)" for an optional control', () => {
  render(
    <>
      <Field label="Name">
        <Input />
      </Field>
      <Field label="Notes">
        <Textarea required={false} />
      </Field>
    </>,
  );
  expect(screen.queryByText('(required)')).toBeNull();
});

it('an aria-disabled Button looks disabled and keeps focus', () => {
  render(<Button aria-disabled="true">Fetch</Button>);
  const button = screen.getByRole('button', { name: 'Fetch' });
  button.focus();
  expect(document.activeElement).toBe(button);
  expect(button.className).toContain('aria-disabled:opacity-50');
});

it('Button defaults to type button and can render as a link', () => {
  render(
    <>
      <Button>Save</Button>
      <Button asChild>
        <a href="/docs">Docs</a>
      </Button>
    </>,
  );
  expect(screen.getByRole('button').getAttribute('type')).toBe('button');
  expect(screen.getByRole('link').hasAttribute('type')).toBe(false);
});

it('text controls are 16px below 640px', () => {
  render(
    <>
      <Input aria-label="a" className="text-foreground" />
      <Textarea aria-label="b" className="text-foreground" />
      <NativeSelect aria-label="c" className="text-foreground" />
    </>,
  );
  for (const name of ['a', 'b', 'c']) {
    const classes = screen.getByLabelText(name).className.split(' ');
    expect(classes).toEqual(expect.arrayContaining(['text-[1rem]', 'sm:text-base', 'min-h-11']));
  }
});

it('controls have no axe violations', async () => {
  const { container } = render(
    <>
      <Button>Save</Button>
      <Field label="Name" hint="As shown">
        <Input />
      </Field>
      <Field label="Notes" error="Required">
        <Textarea />
      </Field>
      <Field label="Status">
        <NativeSelect>
          <option>Open</option>
        </NativeSelect>
      </Field>
      <div>
        <Checkbox id="done" />
        <Label htmlFor="done">Done</Label>
      </div>
      <div>
        <Switch id="live" />
        <Label htmlFor="live">Live</Label>
      </div>
    </>,
  );
  expect(await violations(container)).toEqual([]);
});
