// @vitest-environment happy-dom
import { createApp, nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DefaultLayout from '@/layouts/default.vue';
import { useMeta } from '@/composables/useMeta.js';

const { stub } = await vi.hoisted(async () => {
  const { h } = await import('vue');
  return { stub: (cls) => () => h('i', { class: cls }) };
});
vi.mock('@/components/shells/SprintChip.vue', () => ({ default: stub('chip-probe') }));
vi.mock('@/components/sidebar/Sidebar.vue', () => ({ default: stub('sidebar-probe') }));
vi.mock('@/components/command/CommandPaletteTrigger.vue', () => ({ default: stub('palette-probe') }));
vi.mock('@/components/settings/SettingsTrigger.vue', () => ({ default: stub('settings-probe') }));
vi.mock('@/components/shortcuts/ShortcutsTrigger.vue', () => ({ default: stub('shortcuts-probe') }));
vi.mock('@/components/shells/LiveStatus.vue', () => ({ default: stub('live-probe') }));
vi.mock('@/components/shells/ReadOnlyBadge.vue', () => ({ default: stub('read-only-probe') }));
vi.mock('@/components/sidebar/SidebarToggle.vue', () => ({ default: stub('toggle-probe') }));
vi.mock('@/components/brand/Brand.vue', () => ({ default: stub('brand-probe') }));
vi.mock('@/composables/useLiveUpdates.js', () => ({
  useLiveUpdates: () => ({ isConnected: { value: true }, retry: () => {} }),
}));

let app;
let root;

async function mount() {
  root = document.createElement('div');
  document.body.append(root);
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:rest(.*)*', component: {} }] });
  await router.push('/board');
  app = createApp(DefaultLayout);
  app.use(router);
  app.mount(root);
  await nextTick();
}

afterEach(() => {
  app?.unmount();
  root?.remove();
  useMeta().meta.value = null;
});

describe('default layout', () => {
  it('draws the sprint chip in the app bar while sprints are on', async () => {
    useMeta().meta.value = { sprints: true };
    await mount();
    expect(root.querySelector('.chip-probe')).not.toBeNull();
  });

  it('draws the sprint chip before the meta loads', async () => {
    await mount();
    expect(root.querySelector('.chip-probe')).not.toBeNull();
  });

  it('draws no sprint chip while sprints are off, and drops it when they are turned off', async () => {
    useMeta().meta.value = { sprints: true };
    await mount();
    useMeta().meta.value = { sprints: false };
    await nextTick();
    expect(root.querySelector('.chip-probe')).toBeNull();
    expect(root.querySelector('.live-probe')).not.toBeNull();
  });
});
