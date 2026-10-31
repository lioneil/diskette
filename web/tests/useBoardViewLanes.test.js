// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'diskette.board.lanes';
const columns = ['backlog', 'todo', 'done'].map((name) => ({ name }));

// A fresh copy of the modules each time, since the collapsed set is created when they load.
async function load(dir = '/work/a') {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  useMeta().meta.value = { dir, columns };
  await nextTick();
  return useBoardView();
}

const saved = () => JSON.parse(localStorage.getItem(KEY));

describe('collapsed lanes', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('come back for the same folder', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': ['todo'], '/work/b': ['done'] }));
    const view = await load('/work/a');
    expect([...view.collapsed]).toEqual(['todo']);
  });

  it('are remembered per folder and leave other folders alone', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/b': ['done'] }));
    const view = await load('/work/a');
    view.toggleColumn('backlog');
    await nextTick();
    expect(saved()).toEqual({ '/work/a': ['backlog'], '/work/b': ['done'] });
  });

  it('drop the name of a lane that no longer exists', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': ['gone', 'done'] }));
    const view = await load();
    expect([...view.collapsed]).toEqual(['done']);
  });

  it('forget a lane that no longer exists when the board loads', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': ['gone'] }));
    await load();
    expect(saved()).toEqual({ '/work/a': [] });
  });

  it('leave out a collapsed lane whose column was removed', async () => {
    const view = await load();
    view.toggleColumn('todo');
    await nextTick();
    const { useMeta } = await import('@/composables/useMeta.js');
    useMeta().meta.value = { dir: '/work/a', columns: columns.filter((c) => c.name !== 'todo') };
    view.toggleColumn('backlog');
    await nextTick();
    expect(saved()).toEqual({ '/work/a': ['backlog'] });
  });

  it('leave a lane that is new expanded', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': ['todo'] }));
    const view = await load();
    expect(view.collapsed.has('backlog')).toBe(false);
  });

  it('stay expanded when the saved value is malformed', async () => {
    localStorage.setItem(KEY, 'not json');
    const view = await load();
    expect(view.collapsed.size).toBe(0);
    view.toggleColumn('todo');
    await nextTick();
    expect(saved()).toEqual({ '/work/a': ['todo'] });
  });

  it('stay expanded when the saved value has the wrong shape', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': 'todo' }));
    expect((await load()).collapsed.size).toBe(0);
    localStorage.setItem(KEY, JSON.stringify(['todo']));
    expect((await load()).collapsed.size).toBe(0);
  });

  it('stay expanded when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const view = await load();
    expect(view.collapsed.size).toBe(0);
    view.toggleColumn('todo');
    await nextTick();
    expect(view.collapsed.has('todo')).toBe(true);
  });
});
