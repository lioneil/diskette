import { expect, it } from 'vitest';

it('returns a later millisecond on each read of the clock', () => {
  const first = Date.now();
  expect(Date.now()).toBeGreaterThan(first);
});
