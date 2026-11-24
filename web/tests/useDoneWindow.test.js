// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const DAY = 86400000;

// A fresh copy of the module each time, since the shared state is created when it loads.
async function load() {
  vi.resetModules();
  const { useDoneWindow } = await import('@/composables/useDoneWindow.js');
  return useDoneWindow();
}

describe('useDoneWindow window', () => {
  it('starts with isShowingAll off', async () => {
    expect((await load()).isShowingAll.value).toBe(false);
  });

  it('is 14 days back', async () => {
    const done = await load();
    const now = Date.now();
    expect(done.DAYS).toBe(14);
    expect(done.windowStart(now)).toBe(now - 14 * DAY);
  });
});

describe('useDoneWindow isRecent', () => {
  const start = new Date(2026, 10, 1).getTime();
  let done;
  beforeEach(async () => {
    done = await load();
  });

  it('is true at the start and after it', () => {
    expect(done.isRecent({ resolved: new Date(start).toISOString() }, start)).toBe(true);
    expect(done.isRecent({ resolved: new Date(start + 1).toISOString() }, start)).toBe(true);
  });

  it('is false a millisecond before the start', () => {
    expect(done.isRecent({ resolved: new Date(start - 1).toISOString() }, start)).toBe(false);
  });

  it('is false without a resolved time or with an unreadable one', () => {
    expect(done.isRecent({}, start)).toBe(false);
    expect(done.isRecent({ resolved: 'not a date' }, start)).toBe(false);
  });

  it('reads a date-only value as local midnight', () => {
    expect(done.isRecent({ resolved: '2026-11-01' }, start)).toBe(true);
    expect(done.isRecent({ resolved: '2026-10-31' }, start)).toBe(false);
  });
});
