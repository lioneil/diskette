import { beforeEach, describe, expect, it, vi } from 'vitest';

const listSprints = vi.fn();
vi.mock('@/api/sprints.js', () => ({ listSprints: (...args) => listSprints(...args) }));

// A fresh copy of the module each time, since the sprint list is created when it loads.
async function load() {
  vi.resetModules();
  return (await import('@/composables/useSprints.js')).useSprints();
}

describe('useSprints', () => {
  beforeEach(() => listSprints.mockReset());

  it('fetches again on every reload', async () => {
    listSprints.mockResolvedValue([{ code: 'S1', state: 'planned' }]);
    const { loadSprints, reloadSprints } = await load();
    await loadSprints();
    await reloadSprints();
    expect(listSprints).toHaveBeenCalledTimes(2);
  });

  it('keeps the list when a second caller joins a load already under way', async () => {
    listSprints.mockResolvedValue([{ code: 'S1', state: 'planned' }]);
    const { sprints, isLoaded, loadSprints } = await load();
    await Promise.all([loadSprints(), loadSprints()]);
    expect(listSprints).toHaveBeenCalledTimes(1);
    expect(isLoaded.value).toBe(true);
    expect(sprints.value).toEqual([{ code: 'S1', state: 'planned' }]);
  });

  it('exposes the active sprint, or null', async () => {
    listSprints.mockResolvedValue([
      { code: 'S1', state: 'planned' },
      { code: 'S2', state: 'active' },
    ]);
    const { active, reloadSprints } = await load();
    expect(active.value).toBeNull();
    await reloadSprints();
    expect(active.value.code).toBe('S2');
    listSprints.mockResolvedValue([{ code: 'S1', state: 'planned' }]);
    await reloadSprints();
    expect(active.value).toBeNull();
  });

  it('keeps the previous list when a reload fails', async () => {
    listSprints.mockResolvedValueOnce([{ code: 'S2', state: 'active' }]);
    const { sprints, reloadSprints } = await load();
    await reloadSprints();
    listSprints.mockRejectedValueOnce(new Error('down'));
    await reloadSprints();
    expect(sprints.value).toHaveLength(1);
  });

  it('ignores a response older than the latest request', async () => {
    let slow;
    listSprints.mockReturnValueOnce(new Promise((resolve) => (slow = resolve)));
    const { sprints, reloadSprints } = await load();
    const first = reloadSprints();
    listSprints.mockResolvedValueOnce([{ code: 'NEW', state: 'active' }]);
    await reloadSprints();
    slow([{ code: 'OLD', state: 'planned' }]);
    await first;
    expect(sprints.value.map((sprint) => sprint.code)).toEqual(['NEW']);
  });
  it('records a failed load, and clears it with the next success', async () => {
    listSprints.mockRejectedValueOnce(new Error('down'));
    const { error, isLoaded, loadSprints } = await load();
    await loadSprints();
    expect(error.value.message).toBe('down');
    expect(isLoaded.value).toBe(false);
    listSprints.mockResolvedValueOnce([{ code: 'S1', state: 'planned' }]);
    await loadSprints();
    expect(error.value).toBeNull();
    expect(isLoaded.value).toBe(true);
  });
});
