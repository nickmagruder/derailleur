import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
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

it('Checkbox is a real checkbox in the server HTML', () => {
  const page = document.createElement('div');
  page.innerHTML = renderToString(<Checkbox name="done" />);
  expect(page.querySelector<HTMLInputElement>('input[name=done]')?.type).toBe('checkbox');
  // Nothing else to press that would need a script.
  expect(page.querySelector('button, [role]')).toBeNull();
});

it('a form sends a ticked Checkbox and leaves out an unticked one', () => {
  render(
    <form aria-label="Rides">
      <Checkbox name="done" value="yes" aria-label="Done" />
      <Checkbox name="paid" value="yes" aria-label="Paid" defaultChecked />
    </form>,
  );
  const sent = () => [...new FormData(screen.getByRole<HTMLFormElement>('form')).keys()];
  expect(sent()).toEqual(['paid']);
  fireEvent.click(screen.getByLabelText('Done'));
  fireEvent.click(screen.getByLabelText('Paid'));
  expect(sent()).toEqual(['done']);
});

it('Checkbox is mixed while indeterminate is set', () => {
  const ref = createRef<HTMLInputElement>();
  const { rerender } = render(<Checkbox ref={ref} indeterminate aria-label="All" />);
  const input = screen.getByRole<HTMLInputElement>('checkbox', { name: 'All' });
  expect(ref.current).toBe(input);
  expect(input.indeterminate).toBe(true);
  // The browser clears it on a press, but the prop decides, even if no parent renders.
  fireEvent.click(input);
  expect(input.indeterminate).toBe(true);
  rerender(<Checkbox ref={ref} aria-label="All" />);
  expect(input.indeterminate).toBe(false);
});

it('Checkbox attaches a callback ref once', () => {
  const calls: (HTMLInputElement | null)[] = [];
  const ref = (input: HTMLInputElement | null) => {
    calls.push(input);
  };
  const { rerender } = render(<Checkbox ref={ref} aria-label="Done" />);
  rerender(<Checkbox ref={ref} aria-label="Done" indeterminate />);
  expect(calls).toEqual([screen.getByLabelText('Done')]);
});

it('Checkbox keeps the warning for checked without onChange', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<Checkbox checked aria-label="Done" />);
  expect(error).toHaveBeenCalledWith(expect.stringContaining('without an `onChange` handler'));
  error.mockRestore();
});

it('Checkbox puts className on its square and other props on the input', () => {
  const changes: boolean[] = [];
  const { container } = render(
    <Checkbox
      className="ml-2"
      aria-label="Done"
      aria-invalid
      checked={false}
      onChange={(event) => changes.push(event.target.checked)}
    />,
  );
  const input = screen.getByLabelText('Done');
  expect(container.firstElementChild?.className).toContain('ml-2');
  expect(input.className).not.toContain('ml-2');
  expect(input.getAttribute('aria-invalid')).toBe('true');
  fireEvent.click(input);
  expect(changes).toEqual([true]);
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
