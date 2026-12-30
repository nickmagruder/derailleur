import axe from 'axe-core';

// jsdom computes no colors; tests/contrast.test.ts covers contrast.
export async function violations(element: Element) {
  const result = await axe.run(element, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return result.violations.map((violation) => `${violation.id}: ${violation.help}`);
}
