import { cleanup } from '@testing-library/react';

afterEach(cleanup);

// jsdom has no ResizeObserver, and its matchMedia is replaced with a plain one that never
// matches; tests that care override it.
if (typeof window !== 'undefined') {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
  window.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
