// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/board', params: { code: '' }, query: {} });
});
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push: () => {} }) }));

let app;
let root;

// Mounts a component that calls useBoardScroll on a board holding two cards.
async function mount() {
  vi.resetModules();
  window.matchMedia = () => ({ matches: false });
  const { useBoardScroll } = await import('@/composables/useBoardScroll.js');
  const board = ref(null);
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({
    setup() {
      useBoardScroll(board);
      return () =>
        h('div', { ref: board }, [h('button', { 'data-card': 'DEV-0003' }), h('button', { 'data-card': 'DEV-0004' })]);
    },
  });
  app.mount(root);
  await nextTick();
}

const card = (code) => document.querySelector(`[data-card="${code}"]`);

// Shows each ticket in turn in the drawer, then closes it.
async function showThenClose(...codes) {
  for (const c of codes) {
    route.params = { code: c };
    await nextTick();
  }
  route.params = { code: '' };
  await nextTick();
  await nextTick();
}

describe('Board focus when the ticket drawer closes', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    route.params = { code: '' };
  });

  it('focuses the card of the ticket the drawer shows', async () => {
    await mount();
    await showThenClose('DEV-0004');
    expect(document.activeElement).toBe(card('DEV-0004'));
  });

  it('focuses the card the drawer opened on when the ticket it shows has no card', async () => {
    await mount();
    await showThenClose('DEV-0004', 'DEV-0099');
    expect(document.activeElement).toBe(card('DEV-0004'));
  });

  it('focuses the first card when neither the shown nor the opened ticket has a card', async () => {
    await mount();
    await showThenClose('DEV-0098', 'DEV-0099');
    expect(document.activeElement).toBe(card('DEV-0003'));
  });
});
