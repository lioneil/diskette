// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const tickets = vi.hoisted(() => ({ state: 'loading', reload: vi.fn() }));
const route = vi.hoisted(() => ({ code: null, open: () => {}, close: () => {} }));
const newTicket = vi.hoisted(() => vi.fn());
const archive = vi.hoisted(() => ({ list: () => Promise.reject(new Error('archive down')) }));

vi.mock('@/composables/useTickets.js', () => ({
  useTickets: () => ({ state: ref(tickets.state), reload: tickets.reload }),
}));
vi.mock('@/composables/useTicketRoute.js', () => ({
  useTicketRoute: () => ({ code: route.code, open: route.open, close: route.close }),
}));
vi.mock('@/composables/useNewTicketModal.js', () => ({
  useNewTicketModal: () => ({ open: newTicket }),
}));
vi.mock('@/api/tickets.js', () => ({ listTickets: (...args) => archive.list(...args) }));
vi.mock('@/components/ticket/ItemDetail.vue', async () => {
  const { defineComponent: define, h: render } = await import('vue');
  return {
    default: define({
      props: { code: { type: String, required: true } },
      setup: (props) => () => render('aside', { 'data-item-detail': props.code }),
    }),
  };
});

let app;
let root;
let main;
let overlays;

// The first import of the page's module graph is slow; doing it once here keeps it out of the first test's timeout.
beforeAll(async () => {
  await import('@/components/tickets/TicketsMainWindow.vue');
}, 20000);

const ticket = (code, extra = {}) => ({
  code,
  title: `Ticket ${code}`,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  updated: '2026-11-20T10:00:00Z',
  ...extra,
});

// Mounts a fresh page with the board's modules freshly loaded.
async function mount({ canWrite = true, list = [], code = '' } = {}) {
  vi.resetModules();
  localStorage.clear();
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  globalThis.ResizeObserver = class {
    observe() {}

    disconnect() {}
  };
  main = document.createElement('div');
  overlays = document.createElement('div');
  overlays.id = 'overlays';
  document.body.append(main, overlays);
  route.code = ref(code);
  route.open = vi.fn();
  route.close = vi.fn();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: canWrite,
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }],
    team: [],
  };
  const { useBoard } = await import('@/composables/useBoard.js');
  useBoard().tickets.value = list;
  const TicketsMainWindow = (await import('@/components/tickets/TicketsMainWindow.vue')).default;
  root = document.createElement('div');
  main.append(root);
  app = createApp(defineComponent({ render: () => h(TicketsMainWindow) }));
  app.mount(root);
  await nextTick();
}

const buttonNamed = (name) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === name);
const bodyRows = () => [...root.querySelectorAll('tbody > tr')];

describe('TicketsMainWindow', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    main?.remove();
    overlays?.remove();
    tickets.state = 'loading';
    tickets.reload = vi.fn();
    archive.list = () => Promise.reject(new Error('archive down'));
  });

  it('shows skeleton rows while loading', async () => {
    tickets.state = 'loading';
    await mount();
    expect(bodyRows()).toHaveLength(8);
    expect(root.querySelectorAll('tbody .skeleton-lines-line')).toHaveLength(8 * 9);
    expect(root.querySelector('.empty-state')).toBeNull();
  });

  it('shows the error state with Retry, which loads again', async () => {
    tickets.state = 'error';
    await mount();
    const alert = root.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Cannot load the tickets.');
    expect(root.querySelector('table')).toBeNull();
    buttonNamed('Retry').click();
    expect(tickets.reload).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state with New ticket for a writer', async () => {
    tickets.state = 'empty';
    await mount({ canWrite: true });
    expect(root.querySelector('.empty-state').textContent).toContain('No tickets yet.');
    buttonNamed('New ticket').click();
    expect(newTicket).toHaveBeenCalledWith('');
  });

  it('shows the diskette new command and no button for a reader', async () => {
    tickets.state = 'empty';
    await mount({ canWrite: false });
    const state = root.querySelector('.empty-state');
    expect(state.textContent).toContain('No tickets yet. Create one with');
    expect(state.querySelector('code').textContent.trim()).toBe('diskette new');
    expect(state.querySelector('button')).toBeNull();
  });

  it('shows the archived banner with Retry and keeps the table', async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1')] });
    const { useTicketsView } = await import('@/composables/useTicketsView.js');
    useTicketsView().archived.value = true;
    await vi.waitFor(() => expect(root.textContent).toContain('Cannot load the archived tickets.'));
    expect(bodyRows()).toHaveLength(1);
    const calls = vi.fn(() => Promise.resolve([]));
    archive.list = calls;
    buttonNamed('Retry').click();
    expect(calls).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(root.textContent).not.toContain('Cannot load the archived tickets.'));
  });

  it("opens the drawer for the address's ticket", async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1')], code: 'T-1' });
    expect(overlays.querySelector('[data-item-detail]').getAttribute('data-item-detail')).toBe('T-1');
    bodyRows()[0].click();
    expect(route.open).toHaveBeenCalledWith('T-1');
  });

  it("focuses the closed ticket's row, or the first row when it left", async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1'), ticket('T-2', { updated: '2026-11-19T10:00:00Z' })], code: 'T-2' });
    route.code.value = '';
    await vi.waitFor(() => expect(document.activeElement).toBe(bodyRows()[1]));
    document.activeElement.blur();
    route.code.value = 'T-9';
    await nextTick();
    route.code.value = '';
    await vi.waitFor(() => expect(document.activeElement).toBe(bodyRows()[0]));
  });
});
