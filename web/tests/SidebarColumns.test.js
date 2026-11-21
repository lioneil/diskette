// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/board', params: {}, query: {} });
});
vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ push: () => {} }),
  RouterLink: {
    props: ['to'],
    render() {
      return null;
    },
  },
}));

let app;
let root;

// Mounts the Columns section with the Todo lane isolated, on the given path.
async function mount(path) {
  vi.resetModules();
  localStorage.clear();
  route.path = path;
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done' }] };
  const { useBoardView } = await import('@/composables/useBoardView.js');
  useBoardView().isolateColumn('todo');
  const SidebarColumns = (await import('@/components/sidebar/SidebarColumns.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(SidebarColumns) });
  app.mount(root);
  await nextTick();
}

const todoTitle = () => root.querySelector('nav[aria-label="Columns"] a')?.getAttribute('title');

describe('SidebarColumns tooltip', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('offers to show every column on the board', async () => {
    await mount('/board');
    expect(todoTitle()).toBe('Show every column');
  });

  it('offers to show only the column on the Planning page', async () => {
    await mount('/planning');
    expect(todoTitle()).toBe('Show only Todo');
  });
});
