// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

async function commands({ path = '/board', canWrite = true, sprints = true } = {}) {
  vi.resetModules();
  push.mockReset();
  route.path = path;
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/w', columns: [], team: [], can_write: canWrite, sprints };
  const { useCommands } = await import('@/composables/useCommands.js');
  return useCommands().commands.value;
}

const find = (list, label) => list.find((c) => c.label === label);

describe('the palette commands for Planning', () => {
  it('lists Go to Planning and Go to the board with their sequences on every page', async () => {
    const list = await commands();
    expect(find(list, 'Go to Planning').kbd).toEqual(['G', 'then', 'P']);
    expect(find(list, 'Go to the board').kbd).toEqual(['G', 'then', 'B']);
  });

  it('leaves out Go to Planning while sprints are off', async () => {
    const list = await commands({ sprints: false });
    expect(find(list, 'Go to Planning')).toBeUndefined();
    const labels = list.map((c) => c.label);
    expect(labels.indexOf('Go to Tickets')).toBe(labels.indexOf('Go to the board') + 1);
  });

  it('follows the setting after the commands are made', async () => {
    const { useMeta } = await import('@/composables/useMeta.js');
    const { useCommands } = await import('@/composables/useCommands.js');
    useMeta().meta.value = { dir: '/w', columns: [], team: [], can_write: true, sprints: true };
    const list = useCommands().commands;
    expect(find(list.value, 'Go to Planning')).toBeDefined();
    useMeta().meta.value.sprints = false;
    expect(find(list.value, 'Go to Planning')).toBeUndefined();
    useMeta().meta.value.sprints = true;
    expect(find(list.value, 'Go to Planning')).toBeDefined();
  });

  it('lists Go to Planning while the meta has not loaded', async () => {
    vi.resetModules();
    const { useMeta } = await import('@/composables/useMeta.js');
    useMeta().meta.value = null;
    const { useCommands } = await import('@/composables/useCommands.js');
    expect(find(useCommands().commands.value, 'Go to Planning')).toBeDefined();
  });

  it('goes to Planning', async () => {
    const list = await commands();
    find(list, 'Go to Planning').run();
    expect(push).toHaveBeenCalledWith('/planning');
  });

  it('lists Go to Tickets after Go to Planning and opens /tickets', async () => {
    const list = await commands();
    const labels = list.map((c) => c.label);
    expect(labels.indexOf('Go to Tickets')).toBe(labels.indexOf('Go to Planning') + 1);
    expect(find(list, 'Go to Tickets').kbd).toEqual(['G', 'then', 'T']);
    find(list, 'Go to Tickets').run();
    expect(push).toHaveBeenCalledWith('/tickets');
  });

  it('offers Plan a sprint on the Planning page to a writer only', async () => {
    expect(find(await commands({ path: '/planning' }), 'Plan a sprint').kbd).toEqual(['N']);
    expect(find(await commands({ path: '/planning', canWrite: false }), 'Plan a sprint')).toBeUndefined();
    expect(find(await commands({ path: '/board' }), 'Plan a sprint')).toBeUndefined();
  });

  it('opens the plan dialog', async () => {
    const list = await commands({ path: '/planning' });
    find(list, 'Plan a sprint').run();
    const { useOverlay } = await import('@/composables/useOverlay.js');
    expect(useOverlay().active.value).toBe('sprint');
  });
});
