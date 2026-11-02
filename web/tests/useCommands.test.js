// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

async function commands({ path = '/board', canWrite = true } = {}) {
  vi.resetModules();
  push.mockReset();
  route.path = path;
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/w', columns: [], team: [], can_write: canWrite };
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

  it('goes to Planning', async () => {
    const list = await commands();
    find(list, 'Go to Planning').run();
    expect(push).toHaveBeenCalledWith('/planning');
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
