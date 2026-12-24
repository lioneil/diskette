// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/board', params: {}, query: {} });
});
vi.mock('vue-router', async () => {
  const { h } = await import('vue');
  return {
    useRoute: () => route,
    useRouter: () => ({ push: () => {} }),
    RouterLink: {
      props: ['to'],
      render() {
        return h('a', { href: this.to }, this.$slots.default?.());
      },
    },
  };
});

let app;
let root;

// Mounts the sidebar with three tickets and an epic in two columns, on the given path.
async function mount(path, { sprints = true } = {}) {
  vi.resetModules();
  localStorage.clear();
  route.path = path;
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done' }], sprints };
  const { useBoard } = await import('@/composables/useBoard.js');
  useBoard().tickets.value = [
    { code: 'ABC-0001', column: 'todo', type: 'task' },
    { code: 'ABC-0002', column: 'todo', type: 'bug' },
    { code: 'ABC-0003', column: 'done', type: 'feature' },
    { code: 'ABC-0004', column: 'done', type: 'epic' },
  ];
  const Sidebar = (await import('@/components/sidebar/Sidebar.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(Sidebar) });
  app.mount(root);
  await nextTick();
}

describe('Sidebar', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('draws no Columns section on the board', async () => {
    await mount('/board');
    expect(root.querySelector('nav[aria-label="Columns"]')).toBeNull();
    expect(root.textContent).not.toContain('Columns');
  });

  it('draws no Columns section on the Planning page', async () => {
    await mount('/planning');
    expect(root.querySelector('nav[aria-label="Columns"]')).toBeNull();
    expect(root.textContent).not.toContain('Columns');
  });

  it('links Tickets after Planning and marks it current on /tickets and /tickets/DEV-0042', async () => {
    await mount('/tickets');
    const links = [...root.querySelectorAll('nav[aria-label="Views"] a')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/board', '/planning', '/tickets', '/wiki']);
    expect(root.querySelector('a[href="/tickets"]').getAttribute('aria-current')).toBe('page');
    expect(root.querySelector('a[href="/planning"]').getAttribute('aria-current')).toBeNull();
    app.unmount();
    root.remove();
    await mount('/tickets/DEV-0042');
    expect(root.querySelector('a[href="/tickets"]').getAttribute('aria-current')).toBe('page');
  });

  it('leaves out the Planning row while sprints are off', async () => {
    await mount('/board', { sprints: false });
    const links = [...root.querySelectorAll('nav[aria-label="Views"] a')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/board', '/tickets', '/wiki']);
  });

  it("names each view's shortcut in its row's title", async () => {
    await mount('/board');
    const title = (href) => root.querySelector(`a[href="${href}"]`).getAttribute('title');
    expect(title('/board')).toBe('Board (G then B)');
    expect(title('/planning')).toBe('Planning (G then P)');
    expect(title('/tickets')).toBe('Tickets (G then T)');
    expect(title('/wiki')).toBe('Wiki (G then W)');
    expect(root.querySelector('[aria-disabled="true"]').getAttribute('title')).toBe('Comes with sprint planning');
  });

  it('counts the board tickets on the Board row', async () => {
    await mount('/board');
    expect(root.querySelector('a[href="/board"] .nav-row-count')?.textContent).toBe('3');
  });
});
