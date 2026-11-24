// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { route, replace } = await vi.hoisted(async () => {
  const { reactive: reactiveState } = await import('vue');
  return { route: reactiveState({ path: '/planning', params: {} }), replace: vi.fn() };
});
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ replace }) }));
vi.mock('@/composables/useRecentRecorder.js', () => ({ useRecentRecorder: () => {} }));
vi.mock('@/components/planning/PlanningMainWindow.vue', () => ({ default: { render: () => null } }));

let app;

// Mounts the Planning page with the given meta and route params, and returns the meta ref.
async function mount({ meta, params = {} }) {
  vi.resetModules();
  route.params = params;
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = meta;
  const Page = (await import('@/pages/planning/[code].vue')).default;
  app = createApp({ render: () => h(Page) });
  app.mount(document.createElement('div'));
  return useMeta().meta;
}

describe('the Planning page', () => {
  beforeEach(() => {
    replace.mockReset();
    route.path = '/planning';
  });
  afterEach(() => app?.unmount());

  it('replaces /planning with /board while sprints are off', async () => {
    await mount({ meta: { sprints: false } });
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith('/board');
  });

  it('keeps the ticket code', async () => {
    await mount({ meta: { sprints: false }, params: { code: 'ABC-0001' } });
    expect(replace).toHaveBeenCalledWith('/board/ABC-0001');
  });

  it('leaves the page alone with sprints on', async () => {
    await mount({ meta: { sprints: true } });
    expect(replace).not.toHaveBeenCalled();
  });

  it('leaves the page alone before the meta loads', async () => {
    await mount({ meta: null });
    expect(replace).not.toHaveBeenCalled();
  });

  it('redirects when sprints are turned off while the page is open', async () => {
    const meta = await mount({ meta: { sprints: true }, params: { code: 'ABC-0001' } });
    meta.value.sprints = false;
    await nextTick();
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith('/board/ABC-0001');
  });

  it('leaves the address alone once the view is the board, when sprints are turned off', async () => {
    const meta = await mount({ meta: { sprints: true } });
    app.unmount();
    route.path = '/board';
    meta.value.sprints = false;
    await nextTick();
    expect(replace).not.toHaveBeenCalled();
  });
});
