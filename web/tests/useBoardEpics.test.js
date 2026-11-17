// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'diskette.board.epics';

// A fresh copy of the module each time, since the setting is restored when it loads.
async function load() {
  vi.resetModules();
  const { useBoardEpics } = await import('@/composables/useBoardEpics.js');
  return useBoardEpics();
}

describe('useBoardEpics', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('is off with empty storage', async () => {
    expect((await load()).isShowingEpics.value).toBe(false);
  });

  it('restores true', async () => {
    localStorage.setItem(KEY, 'true');
    expect((await load()).isShowingEpics.value).toBe(true);
  });

  it('stays off for any other saved value', async () => {
    for (const saved of ['TRUE', '1', 'yes', 'false']) {
      localStorage.setItem(KEY, saved);
      expect((await load()).isShowingEpics.value).toBe(false);
    }
  });

  it('stays off when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect((await load()).isShowingEpics.value).toBe(false);
  });

  it('saves each change', async () => {
    const epics = await load();
    epics.isShowingEpics.value = true;
    await nextTick();
    expect(localStorage.getItem(KEY)).toBe('true');
    epics.isShowingEpics.value = false;
    await nextTick();
    expect(localStorage.getItem(KEY)).toBe('false');
  });

  it('keeps the change when storage refuses to save', async () => {
    const epics = await load();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    epics.isShowingEpics.value = true;
    await nextTick();
    expect(epics.isShowingEpics.value).toBe(true);
  });

  it('leaves only epics off the board while off, and nothing while on', async () => {
    const epics = await load();
    expect(epics.isOnBoard({ type: 'epic' })).toBe(false);
    expect(epics.isOnBoard({ type: 'feature' })).toBe(true);
    epics.isShowingEpics.value = true;
    expect(epics.isOnBoard({ type: 'epic' })).toBe(true);
    expect(epics.isOnBoard({ type: 'feature' })).toBe(true);
  });
});
