// Checks what jsdom can't: Tab order, focus rings, the sheet's focus trap,
// reduced motion, forced colors, and the names and states the browser gives a
// screen reader. Drives an installed Edge or Chrome, so it adds no dependency.
// Run it with `npm run check:browser`; set BROWSER_PATH if neither is found.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { setTimeout as sleep } from 'node:timers/promises';
import { createServer } from 'vite';

interface AxNode {
  role?: { value: string };
  name?: { value: string };
  description?: { value: string };
  properties?: { name: string; value: { value?: unknown } }[];
}

interface Reply {
  id: number;
  result?: unknown;
  error?: unknown;
}

const browserPath = [
  process.env.BROWSER_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));
if (!browserPath) throw new Error('No Edge or Chrome found: set BROWSER_PATH');

const axeSource = readFileSync(
  createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
  'utf8',
);

async function until<T>(what: string, read: () => Promise<T> | T): Promise<NonNullable<T>> {
  for (let tries = 0; tries < 150; tries++) {
    const value = await Promise.resolve()
      .then(read)
      .catch(() => null);
    if (value) return value;
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${what}`);
}

async function openBrowser(path: string, flags: string[] = []) {
  const profile = mkdtempSync(join(tmpdir(), 'derailleur-browser-'));
  const child = spawn(
    path,
    [
      '--headless=new',
      '--no-first-run',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-sync',
      '--remote-debugging-pipe',
      `--user-data-dir=${profile}`,
      ...flags,
      'about:blank',
    ],
    // The browser reads commands from the fourth stream and answers on the fifth.
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  const exited = new Promise((resolve) => child.once('exit', resolve));

  // Killing it would leave helper processes holding the profile's files on Windows.
  let quit: () => unknown = () => child.kill();
  const close = async () => {
    await quit();
    await Promise.race([exited, sleep(5000, null, { ref: false }).then(() => child.kill())]);
    for (let tries = 0; existsSync(profile); tries++) {
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch {
        if (tries === 15) {
          console.warn(`Left ${profile}: the browser still holds it`);
          return;
        }
        await sleep(200);
      }
    }
  };

  try {
    const commands = child.stdio[3] as Writable;
    const replies = child.stdio[4] as Readable;
    commands.on('error', () => {}); // The browser closes its end when it quits.

    let lastId = 0;
    let sessionId = '';
    const waiting = new Map<number, (message: Reply) => void>();
    let partial = '';
    replies.setEncoding('utf8').on('data', (chunk: string) => {
      const messages = (partial + chunk).split('\0');
      partial = messages.pop() ?? '';
      for (const text of messages) {
        const message = JSON.parse(text) as Reply;
        waiting.get(message.id)?.(message);
        waiting.delete(message.id);
      }
    });
    // Without this, a crashed browser would leave the check waiting forever.
    replies.on('close', () => {
      for (const [id, answer] of waiting) answer({ id, error: 'the browser closed' });
      waiting.clear();
    });
    const send = <T>(method: string, params: object = {}) =>
      new Promise<T>((resolve, reject) => {
        if (replies.destroyed) return reject(new Error(`${method}: the browser closed`));
        const id = ++lastId;
        waiting.set(id, ({ result, error }) =>
          error ? reject(new Error(`${method}: ${JSON.stringify(error)}`)) : resolve(result as T),
        );
        commands.write(
          `${JSON.stringify({ id, method, params, sessionId: sessionId || undefined })}\0`,
        );
      });

    const tab = await until('a tab', async () => {
      const { targetInfos } = await send<{ targetInfos: { type: string; targetId: string }[] }>(
        'Target.getTargets',
      );
      return targetInfos.find(({ type }) => type === 'page');
    });
    ({ sessionId } = await send<{ sessionId: string }>('Target.attachToTarget', {
      targetId: tab.targetId,
      flatten: true,
    }));

    // The reply may never come: the browser can close the connection first.
    quit = () => void send('Browser.close').catch(() => child.kill());

    const evaluate = async <T>(expression: string) => {
      const { result, exceptionDetails } = await send<{
        result: { value: T };
        exceptionDetails?: unknown;
      }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(JSON.stringify(exceptionDetails));
      return result.value;
    };

    const keys = {
      Tab: [9],
      Enter: [13, '\r'],
      ' ': [32, ' '],
      Escape: [27],
      ArrowRight: [39],
    } as const;
    const press = async (key: keyof typeof keys, shift = false) => {
      const [windowsVirtualKeyCode, text] = keys[key];
      const event = { key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode };
      const modifiers = shift ? 8 : 0;
      const type = text ? 'keyDown' : 'rawKeyDown';
      await send('Input.dispatchKeyEvent', { ...event, modifiers, type, text });
      await send('Input.dispatchKeyEvent', { ...event, modifiers, type: 'keyUp' });
      await sleep(50);
    };

    /** Presses the mouse at a point in the window. */
    const click = async (x: number, y: number) => {
      const event = { x, y, button: 'left', clickCount: 1 };
      await send('Input.dispatchMouseEvent', { ...event, type: 'mousePressed' });
      await send('Input.dispatchMouseEvent', { ...event, type: 'mouseReleased' });
      await sleep(50);
    };

    /** What a screen reader is told about an element, such as `switch "Live" checked=true`. */
    const describe = async (expression = 'document.activeElement') => {
      const { result } = await send<{ result: { objectId: string } }>('Runtime.evaluate', {
        expression,
      });
      const { nodes } = await send<{ nodes: AxNode[] }>('Accessibility.getPartialAXTree', {
        objectId: result.objectId,
        fetchRelatives: false,
      });
      const [node] = nodes;
      const states = ['checked', 'disabled', 'modal', 'required'].flatMap((name) => {
        const value = node.properties?.find((property) => property.name === name)?.value.value;
        return value === undefined || (value === false && name === 'required')
          ? []
          : [`${name}=${String(value)}`];
      });
      const description = node.description?.value ? [`(${node.description.value})`] : [];
      return [node.role?.value, `"${node.name?.value ?? ''}"`, ...description, ...states].join(' ');
    };

    const open = async (url: string, width: number, features: Record<string, string> = {}) => {
      await send('Emulation.setDeviceMetricsOverride', {
        width,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await send('Emulation.setEmulatedMedia', {
        features: Object.entries(features).map(([name, value]) => ({ name, value })),
      });
      await send('Page.navigate', { url: 'about:blank' });
      await send('Page.navigate', { url });
      await until('the page', () => evaluate<boolean>(`!!document.querySelector('main')`));
    };

    const axe = async (state: string) => {
      await evaluate(`${axeSource}; 0`);
      const violations = await evaluate<string[]>(
        `axe.run().then(({ violations }) => violations.map(({ id, nodes }) =>
          id + ': ' + nodes.map(({ target }) => target.join(' ')).join(', ')))`,
      );
      assert.deepEqual(violations, [], `axe, ${state}`);
    };

    return { axe, click, close, describe, evaluate, open, press };
  } catch (error) {
    await close();
    throw error;
  }
}

type Browser = Awaited<ReturnType<typeof openBrowser>>;

const button = (text: string) =>
  `[...document.querySelectorAll('button')].find((el) => el.textContent === '${text}')`;

/** The box a checkbox draws; the input over it is transparent, so its own styles don't show. */
const checkboxBox = (input: string) =>
  `${input}.parentElement.querySelector('[data-slot=checkbox-box]')`;

/** The toggle's icons that show, such as `sun`. */
const shownIcons = ({ evaluate }: Browser) =>
  evaluate<string[]>(
    `[...document.querySelectorAll('header button [data-icon]')]
      .filter((icon) => getComputedStyle(icon).display !== 'none')
      .map((icon) => icon.dataset.icon)`,
  );

const isDark = ({ evaluate }: Browser) =>
  evaluate<boolean>(`document.documentElement.classList.contains('dark')`);

/** Only the icon matching the page shows at rest, whatever put `.dark` there. */
async function checkRestingIcon(browser: Browser) {
  const toggleDark = () => browser.evaluate(`document.documentElement.classList.toggle('dark')`);
  assert.deepEqual(await shownIcons(browser), ['sun'], 'icon without .dark');
  await toggleDark();
  assert.deepEqual(await shownIcons(browser), ['moon'], 'icon with .dark');
  await toggleDark();
}

/** The word under the toggle neither moves the header nor leaves a narrow window. */
async function checkModeWord(browser: Browser, url: string) {
  const { axe, describe, evaluate, open, press } = browser;
  await evaluate('localStorage.clear()');
  await open(url, 320, { 'prefers-color-scheme': 'light' });
  const height = () => evaluate<number>(`document.querySelector('header').offsetHeight`);
  const before = await height();
  await evaluate(`document.querySelector('header button').focus()`);
  // Dark, light, system: each word in turn.
  for (const mode of ['Dark', 'Light', 'System']) {
    await press('Enter');
    assert.equal(await describe(), `button "Color mode: ${mode}"`);
    const word = await evaluate<{ text: string; left: number; right: number }>(
      `(({ textContent }, { left, right }) => ({ text: textContent, left, right }))(
        document.querySelector('header button span'),
        document.querySelector('header button span').getBoundingClientRect())`,
    );
    assert.equal(word.text, mode);
    const clicks = `getComputedStyle(document.querySelector('header button span')).pointerEvents`;
    assert.equal(await evaluate(clicks), 'none', `"${mode}" takes no clicks`);
    assert.ok(word.left >= 0 && word.right <= 320, `"${mode}" is inside a 320px window`);
    assert.equal(await height(), before, `header height with "${mode}" showing`);
    await axe(`mode word ${mode}`);
  }
  await until('the word to go', async () => (await shownIcons(browser)).join() === 'sun');
}

/** Tabs through the page, failing on a control without a visible 2px ring. */
async function tabStops({ describe, evaluate, press }: Browser) {
  const stops: string[] = [];
  for (let presses = 0; presses < 40; presses++) {
    await press('Tab');
    if (await evaluate<boolean>('document.activeElement === document.body')) return stops;
    const stop = await describe();
    const ring = await evaluate<string>(
      `(({ outlineStyle, outlineWidth, outlineOffset }) =>
        [outlineStyle, outlineWidth, outlineOffset].join(' '))(getComputedStyle(
          document.activeElement.type === 'checkbox'
            ? ${checkboxBox('document.activeElement')}
            : document.activeElement))`,
    );
    assert.equal(ring, 'solid 2px 2px', `focus ring on ${stop}`);
    stops.push(stop);
  }
  throw new Error(`Tab never left the page: ${stops.join(', ')}`);
}

const STOPS = [
  'link "Home"',
  'link "Routes"',
  'button "Color mode: System"',
  'textbox "Name" (First and last) required=true',
  'combobox "State"',
  'textbox "Notes"',
  'checkbox "Done" checked=false',
  'checkbox "Some" checked=mixed',
  'checkbox "Paid" checked=true',
  'checkbox "Agree" checked=false',
  'switch "Live" checked=false',
  'switch "Alerts" checked=true',
  'button "Open details"',
  'button "Save"',
  'button "Saving" disabled=true',
];

/** Every checkbox, with the size of its box and the mark that shows in it. */
const checkboxes = ({ evaluate }: Browser) =>
  evaluate<string[]>(
    `[...document.querySelectorAll('input[type=checkbox]')].map((input) => {
      const box = ${checkboxBox('input')};
      const marks = [...box.querySelectorAll('path')]
        .filter((path) => {
          const { display, stroke } = getComputedStyle(path);
          return display !== 'none' && stroke !== getComputedStyle(box).backgroundColor;
        })
        .map((path) => path.dataset.mark);
      return [input.id, box.offsetWidth + 'x' + box.offsetHeight, ...marks].join(' ');
    })`,
  );

const CHECKBOXES = [
  'done 20x20',
  'some 20x20 dash',
  'paid 20x20 tick',
  'agree 20x20',
  'closed 20x20 tick',
];

/** Fails unless each box has a border that shows, and the invalid one's differs. */
async function checkBorders({ evaluate }: Browser) {
  const [page, ...borders] = await evaluate<string[]>(
    `[getComputedStyle(document.body).backgroundColor,
      ...[...document.querySelectorAll('[data-slot=checkbox-box]')].map((box) => {
        const { borderTopStyle, borderTopWidth, borderTopColor } = getComputedStyle(box);
        return [borderTopStyle, borderTopWidth, borderTopColor].join(' ');
      })]`,
  );
  assert.equal(borders.length, CHECKBOXES.length, 'number of boxes');
  for (const border of borders) {
    assert.match(border, /^solid 1px /, 'border of a checkbox');
    assert.notEqual(border, `solid 1px ${page}`, 'border of a checkbox against the page');
  }
  const [done, , , agree] = borders;
  assert.notEqual(agree, done, 'border of an invalid checkbox');
}

/** Waits for the table's box to be a Tab stop, or to stop being one. */
const tableIsStop = ({ evaluate }: Browser, stop: boolean) =>
  until(`the table ${stop ? 'to be' : 'not to be'} a Tab stop`, () =>
    evaluate<boolean>(
      `document.querySelector('[role=region]').hasAttribute('tabindex') === ${stop}`,
    ),
  );

async function checkKeyboard(browser: Browser, url: string) {
  const { axe, click, describe, evaluate, open, press } = browser;
  const focus = (expression: string) => evaluate(`${expression}.focus()`);

  // The system's look decides the toggle's order, so it can't be left to the machine's.
  await open(url, 1000, { 'prefers-color-scheme': 'light' });
  await tableIsStop(browser, false);
  assert.deepEqual(await tabStops(browser), STOPS, 'Tab order, names and states');
  assert.deepEqual(await checkboxes(browser), CHECKBOXES, 'boxes and marks');
  await checkBorders(browser);
  assert.equal(await describe(`document.querySelector('[role=region]')`), 'region "Routes"');

  await focus(`document.getElementById('done')`);
  await press(' ');
  assert.equal(await describe(), 'checkbox "Done" checked=true');
  // Two opposite corners: the whole 44px square takes the press, not just the box in it.
  const square = await evaluate<{ x: number; y: number; width: number; height: number }>(
    `document.getElementById('done').parentElement.getBoundingClientRect().toJSON()`,
  );
  assert.deepEqual([square.width, square.height], [44, 44], 'size of the checkbox square');
  await click(square.x + 2, square.y + 2);
  assert.equal(await describe(), 'checkbox "Done" checked=false', 'a press at the top left');
  await click(square.x + 42, square.y + 42);
  assert.equal(await describe(), 'checkbox "Done" checked=true', 'a press at the bottom right');
  await focus(`document.getElementById('live')`);
  await press(' ');
  assert.equal(await describe(), 'switch "Live" checked=true');
  await checkRestingIcon(browser);
  await focus(`document.querySelector('header button')`);
  await press('Enter');
  assert.equal(await describe(), 'button "Color mode: Dark"');
  assert.deepEqual([await isDark(browser), await shownIcons(browser)], [true, ['moon']]);
  await press('Enter');
  assert.equal(await describe(), 'button "Color mode: Light"');
  assert.deepEqual([await isDark(browser), await shownIcons(browser)], [false, ['sun']]);

  await focus(button('Save'));
  await press('Enter');
  assert.equal(await isDark(browser), false);
  assert.equal(
    await describe(`document.querySelector('[required]')`),
    'textbox "Name" (First and last Enter a name) required=true',
  );
  await axe('light, with errors');

  await focus(button('Open details'));
  await press('Enter');
  assert.equal(await describe(), 'button "Open details"', 'the side panel leaves focus alone');
  await axe('side panel');
  await focus(button('Close'));
  await press('Enter');
  assert.equal(await describe(), 'button "Open details"', 'closing the side panel');

  await evaluate('localStorage.clear()'); // The mode picked above would win over the system's.
  await open(url, 1000, { 'prefers-color-scheme': 'dark' });
  await until('dark mode', () =>
    evaluate<boolean>(`document.documentElement.classList.contains('dark')`),
  );
  await focus(button('Save'));
  await press('Enter');
  await axe('dark, with errors');
}

async function checkNarrow(browser: Browser, url: string) {
  const { axe, describe, evaluate, open, press } = browser;
  await open(url, 375);
  await evaluate(`${button('Saving')}.focus()`);
  await press('Tab');
  assert.equal(await describe(), 'region "Routes"', 'a table that scrolls is a Tab stop');
  // Chrome can focus any box that scrolls; other browsers need the attribute.
  await tableIsStop(browser, true);
  await press('ArrowRight');
  await until('the table to scroll', () =>
    evaluate<boolean>(`document.querySelector('[role=region]').scrollLeft > 0`),
  );

  // The same page gets wider and narrower, as when a phone turns.
  const resize = (width: string) =>
    evaluate(`document.querySelector('main').style.width = '${width}',
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
  await resize('1000px');
  await tableIsStop(browser, true);
  assert.equal(await describe(), 'region "Routes"', 'a focused table keeps focus when it fits');
  await evaluate('document.activeElement.blur()');
  await tableIsStop(browser, false);
  await resize('');
  await tableIsStop(browser, true);

  await evaluate(`${button('Open details')}.focus()`);
  await press('Enter');
  assert.equal(await describe(), 'button "Close"', 'the sheet takes focus');
  assert.equal(
    await describe(`document.querySelector('[role=dialog]')`),
    'dialog "Ride details" modal=true',
  );
  await sleep(300); // Let the sheet finish sliding, so axe sees it in place.
  await axe('sheet');
  await press('Tab');
  assert.equal(await describe(), 'textbox "Title"');
  await press('Tab');
  assert.equal(await describe(), 'button "Close"', 'Tab stays in the sheet');
  await press('Tab', true);
  assert.equal(await describe(), 'textbox "Title"', 'Shift+Tab stays in the sheet');
  await press('Escape');
  assert.equal(await describe(), 'button "Open details"', 'Escape returns focus');
  assert.equal(await evaluate(`document.querySelector('[role=dialog]')`), null);

  for (const [motion, slides] of [
    ['no-preference', true],
    ['reduce', false],
  ] as const) {
    await open(url, 375, { 'prefers-reduced-motion': motion });
    const moved = await evaluate<boolean>(
      `${button('Open details')}.click(),
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() =>
        resolve(document.querySelector('[role=dialog]').getAnimations().length > 0))))`,
    );
    assert.equal(moved, slides, `sheet motion, ${motion}`);
  }
}

async function checkForcedColors(browser: Browser, url: string) {
  await browser.open(url, 1000);
  await tableIsStop(browser, false);
  assert.ok(await browser.evaluate(`matchMedia('(forced-colors: active)').matches`));
  assert.deepEqual(await tabStops(browser), STOPS, 'Tab order in forced colors');
  assert.deepEqual(await checkboxes(browser), CHECKBOXES, 'boxes and marks in forced colors');
  // Fills are dropped here, so an outline has to carry each of these.
  const lost = await browser.evaluate<string[]>(
    `[...document.querySelectorAll('[data-shape], [role=switch], [role=switch] > span, [data-slot=checkbox-box]')]
      .filter((el) => {
        const style = getComputedStyle(el);
        const behind = getComputedStyle(document.body).backgroundColor;
        return !['border-top', 'outline'].some((edge) => {
          const color = style.getPropertyValue(edge + '-color');
          return style.getPropertyValue(edge + '-style') !== 'none' &&
            style.getPropertyValue(edge + '-width') !== '0px' &&
            color !== behind && !/^rgba\\(.*, 0\\)$/.test(color);
        });
      })
      .map((el) => el.outerHTML)`,
  );
  assert.deepEqual(lost, [], 'outlines in forced colors');
  const icon = await browser.evaluate<boolean>(
    `[...document.querySelectorAll('header button svg')]
      .filter((svg) => getComputedStyle(svg).display !== 'none')
      .every((svg) => getComputedStyle(svg).stroke !== getComputedStyle(document.body).backgroundColor)`,
  );
  assert.ok(icon, 'the toggle icon shows in forced colors');
}

const server = await createServer({
  configFile: 'vite.config.ts',
  root: 'playground',
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0 },
});
try {
  await server.listen();
  const url = `${server.resolvedUrls?.local[0]}browser-check.html`;
  // One browser at a time: forced colors can only be turned on at launch.
  for (const [flags, checks] of [
    [[], [checkKeyboard, checkNarrow, checkModeWord]],
    [['--force-high-contrast'], [checkForcedColors]],
  ] as const) {
    const browser = await openBrowser(browserPath, [...flags]);
    try {
      for (const check of checks) {
        await check(browser, url);
        console.log(`ok: ${check.name}`);
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await server.close();
}
