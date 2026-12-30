export type Level = 0 | 1 | 2 | 3;

/** Anything that is not exactly 1, 2 or 3 is level 0: none or unknown. */
export function toLevel(value: unknown): Level {
  return value === 1 || value === 2 || value === 3 ? value : 0;
}
