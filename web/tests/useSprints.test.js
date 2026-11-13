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

  it('sends a new request when a reload overtook the first load and failed', async () => {
    let slow;
    listSprints.mockReturnValueOnce(new Promise((resolve) => (slow = resolve)));
    const { sprints, isLoaded, loadSprints, reloadSprints } = await load();
    const first = loadSprints();
    listSprints.mockRejectedValueOnce(new Error('down'));
    await reloadSprints();
    slow([{ code: 'OLD', state: 'planned' }]);
    await first;
    listSprints.mockResolvedValueOnce([{ code: 'S1', state: 'planned' }]);
    await loadSprints();
    expect(listSprints).toHaveBeenCalledTimes(3);
    expect(isLoaded.value).toBe(true);
    expect(sprints.value.map((sprint) => sprint.code)).toEqual(['S1']);
  });

  it('sends a new request when asked while an overtaken first load is still running', async () => {
    let slow;
    listSprints.mockReturnValueOnce(new Promise((resolve) => (slow = resolve)));
    const { sprints, loadSprints, reloadSprints } = await load();
    const first = loadSprints();
    listSprints.mockRejectedValueOnce(new Error('down'));
    await reloadSprints();
    listSprints.mockResolvedValueOnce([{ code: 'S1', state: 'planned' }]);
    const retry = loadSprints();
    slow([{ code: 'OLD', state: 'planned' }]);
    await Promise.all([first, retry]);
    expect(listSprints).toHaveBeenCalledTimes(3);
    expect(sprints.value.map((sprint) => sprint.code)).toEqual(['S1']);
  });

  it('sends no request for a load once a load has given the list, after a reload', async () => {
    listSprints.mockResolvedValue([{ code: 'S1', state: 'planned' }]);
    const { loadSprints, reloadSprints } = await load();
    await loadSprints();
    await reloadSprints();
    await loadSprints();
    expect(listSprints).toHaveBeenCalledTimes(2);
  });

  it('joins the newer load when an overtaken first load fails after it started', async () => {
    let failFirst;
    listSprints.mockReturnValueOnce(new Promise((resolve, reject) => (failFirst = reject)));
    const { sprints, isLoaded, loadSprints, reloadSprints } = await load();
    const first = loadSprints();
    listSprints.mockRejectedValueOnce(new Error('down'));
    await reloadSprints();
    let answer;
    listSprints.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const retry = loadSprints();
    failFirst(new Error('late'));
    await new Promise((resolve) => setTimeout(resolve));
    const other = loadSprints();
    expect(listSprints).toHaveBeenCalledTimes(3);
    answer([{ code: 'S1', state: 'planned' }]);
    await Promise.all([first, retry, other]);
    expect(isLoaded.value).toBe(true);
    expect(sprints.value.map((sprint) => sprint.code)).toEqual(['S1']);
  });

  it('sends no request for a load when an overtaken first load fails after a newer load gave the list', async () => {
    let failFirst;
    listSprints.mockReturnValueOnce(new Promise((resolve, reject) => (failFirst = reject)));
    const { loadSprints, reloadSprints } = await load();
    const first = loadSprints();
    listSprints.mockRejectedValueOnce(new Error('down'));
    await reloadSprints();
    listSprints.mockResolvedValueOnce([{ code: 'S1', state: 'planned' }]);
    await loadSprints();
    failFirst(new Error('late'));
    await first;
    await loadSprints();
    expect(listSprints).toHaveBeenCalledTimes(3);
  });

  it('resolves a reload once a newer request has answered', async () => {
    let answerFirst;
    let answerSecond;
    listSprints.mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)));
    listSprints.mockReturnValueOnce(new Promise((resolve) => (answerSecond = resolve)));
    const { sprints, reloadSprints } = await load();
    let read = null;
    const reload = reloadSprints().then(() => {
      read = sprints.value.map((sprint) => sprint.code);
    });
    const newer = reloadSprints();
    answerFirst([{ code: 'OLD', state: 'planned' }]);
    await new Promise((resolve) => setTimeout(resolve));
    answerSecond([{ code: 'NEW', state: 'planned' }]);
    await Promise.all([reload, newer]);
    expect(read).toEqual(['NEW']);
  });
});
