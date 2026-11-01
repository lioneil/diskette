// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  useMeta().meta.value = { dir: '/work/a', columns: [{ name: 'backlog' }] };
  await nextTick();
  return useBoardView();
}

describe('the priority ranks', () => {
  it('run from Critical to Trivial', async () => {
    const { PRIORITY_RANK } = await load();
    expect(PRIORITY_RANK).toEqual({ Critical: 0, High: 1, Medium: 2, Low: 3, Trivial: 4 });
  });
});
