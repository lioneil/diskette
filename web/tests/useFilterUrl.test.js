// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBoardView } from '@/composables/useBoardView.js';
import { useFilterUrl } from '@/composables/useFilterUrl.js';

/** @type {import('vue').App[]} */
const apps = [];

/**
 * Mounts a component that runs `useFilterUrl` on a memory-history router opened at an address.
 *
 * @param {string} address - The address to open.
 * @returns {Promise<{ router: import('vue-router').Router, push: import('vitest').MockInstance, replace: import('vitest').MockInstance }>} The router and spies on its `push` and `replace`.
 */
async function openBoard(address) {
  const page = { render: () => null };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/board/:code?', component: page }],
  });
  const push = vi.spyOn(router, 'push');
  const replace = vi.spyOn(router, 'replace');
  await router.push(address);
  push.mockClear();
  const app = createApp({
    setup() {
      useFilterUrl();
      return () => h('div');
    },
  });
  app.use(router);
  app.mount(document.createElement('div'));
  apps.push(app);
  await router.isReady();
  await new Promise((resolve) => setTimeout(resolve, 0));
  return { router, push, replace };
}

afterEach(() => {
  apps.splice(0).forEach((app) => app.unmount());
  const { filters, DEFAULT_FILTERS } = useBoardView();
  for (const key of Object.keys(DEFAULT_FILTERS)) filters[key] = [];
  vi.restoreAllMocks();
});

describe('useFilterUrl', () => {
  it('drops a sprint filter from the address', async () => {
    const { router, push, replace } = await openBoard('/board?sprint[0]=SPRINT-0001');
    expect(router.currentRoute.value.fullPath).toBe('/board');
    expect(replace).toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('keeps the other filters', async () => {
    const { router } = await openBoard('/board?sprint[0]=SPRINT-0001&type[0]=bug');
    expect(router.currentRoute.value.query).toEqual({ 'type[0]': 'bug' });
  });

  it('keeps the ticket path', async () => {
    const { router } = await openBoard('/board/DEV-0001?sprint[0]=SPRINT-0001');
    expect(router.currentRoute.value.path).toBe('/board/DEV-0001');
    expect(router.currentRoute.value.query).toEqual({});
  });

  it('reads epic keys from the address', async () => {
    await openBoard('/board?epic[0]=E-1&epic[1]=none');
    const { filters, NONE } = useBoardView();
    expect(filters.epic).toEqual(['E-1', NONE]);
  });

  it('writes the chosen epics to the address', async () => {
    const { router } = await openBoard('/board');
    const { filters, NONE } = useBoardView();
    filters.epic = ['E-1', NONE];
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(router.currentRoute.value.query).toEqual({ 'epic[0]': 'E-1', 'epic[1]': 'none' });
  });
});
