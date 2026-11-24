// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'diskette.board.done';
const DAY = 86400000;

// A fresh copy of the modules each time, since the setting is restored when they load.
async function load(sprints = [], meta = null) {
  vi.resetModules();
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useDoneWindow } = await import('@/composables/useDoneWindow.js');
  useSprints().sprints.value = sprints;
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = meta;
  return { ...useDoneWindow(), meta: useMeta().meta };
}

const ACTIVE = [{ state: 'active', start: '2026-11-01' }];

describe('useDoneWindow setting', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('is sprint with empty storage', async () => {
    expect((await load()).setting.value).toBe('sprint');
  });

  it('restores days', async () => {
    localStorage.setItem(KEY, 'days');
    expect((await load()).setting.value).toBe('days');
  });

  it('falls back to sprint for an unknown value', async () => {
    localStorage.setItem(KEY, 'weekly');
    expect((await load()).setting.value).toBe('sprint');
  });

  it('falls back to sprint when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect((await load()).setting.value).toBe('sprint');
  });

  it('writes a change to storage', async () => {
    const done = await load();
    done.setting.value = 'days';
    await nextTick();
    expect(localStorage.getItem(KEY)).toBe('days');
  });

  it('keeps a change when storage throws', async () => {
    const done = await load();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    done.setting.value = 'days';
    await nextTick();
    expect(done.setting.value).toBe('days');
  });

  it('starts with isShowingAll off', async () => {
    expect((await load()).isShowingAll.value).toBe(false);
  });
});

describe('useDoneWindow window', () => {
  beforeEach(() => localStorage.clear());

  it('starts at local midnight of the active sprint start', async () => {
    const done = await load(ACTIVE);
    expect(done.windowStart(Date.now())).toBe(new Date(2026, 10, 1).getTime());
    expect(done.source.value).toBe('sprint');
  });

  it('is 14 days back with the days setting', async () => {
    localStorage.setItem(KEY, 'days');
    const done = await load(ACTIVE);
    const now = Date.now();
    expect(done.windowStart(now)).toBe(now - 14 * DAY);
    expect(done.source.value).toBe('days');
  });

  it('is 14 days back with no active sprint', async () => {
    const done = await load([{ state: 'planned', start: '2026-12-01' }]);
    const now = Date.now();
    expect(done.windowStart(now)).toBe(now - 14 * DAY);
    expect(done.source.value).toBe('days');
  });
});

describe('useDoneWindow isRecent', () => {
  const start = new Date(2026, 10, 1).getTime();
  let done;
  beforeEach(async () => {
    localStorage.clear();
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

describe('useDoneWindow with sprints off', () => {
  beforeEach(() => localStorage.clear());

  it('shows the last 14 days while sprints are off', async () => {
    localStorage.setItem(KEY, 'sprint');
    const done = await load(ACTIVE, { sprints: false });
    const now = Date.now();
    expect(done.source.value).toBe('days');
    expect(done.windowStart(now)).toBe(now - 14 * DAY);
  });

  it('keeps the stored choice while sprints are off and after they are back on', async () => {
    localStorage.setItem(KEY, 'sprint');
    const done = await load(ACTIVE, { sprints: false });
    await nextTick();
    expect(done.setting.value).toBe('sprint');
    expect(localStorage.getItem(KEY)).toBe('sprint');
    done.meta.value.sprints = true;
    expect(done.source.value).toBe('sprint');
  });

  it('follows the sprint while the meta has not loaded', async () => {
    localStorage.setItem(KEY, 'sprint');
    expect((await load(ACTIVE, null)).source.value).toBe('sprint');
  });
});
