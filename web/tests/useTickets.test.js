// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const listTickets = vi.fn();
const getMeta = vi.fn();
vi.mock('@/api/tickets.js', () => ({ listTickets: (...args) => listTickets(...args) }));
vi.mock('@/api/meta.js', () => ({ getMeta: (...args) => getMeta(...args) }));
vi.mock('@/composables/useLiveUpdates.js', async () => {
  const { ref } = await import('vue');
  return { useLiveUpdates: () => ({ pulse: ref(0) }) };
});

// Runs useTickets inside a mounted component, since it loads on mount.
async function mount(before) {
  vi.resetModules();
  localStorage.clear();
  if (before) await before();
  const { useTickets } = await import('@/composables/useTickets.js');
  let result;
  createApp({
    setup() {
      result = useTickets();
      return () => h('div');
    },
  }).mount(document.createElement('div'));
  return result;
}

const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  await nextTick();
};

describe('the Tickets page state', () => {
  beforeEach(() => {
    listTickets.mockReset();
    getMeta.mockReset();
    getMeta.mockResolvedValue({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true });
  });

  it('is loading until the first load settles', async () => {
    listTickets.mockResolvedValue([{ code: 'A-1', title: 'One', column: 'todo' }]);
    const page = await mount();
    expect(page.state.value).toBe('loading');
    await settle();
    expect(page.state.value).toBe('ready');
  });

  it('is error when the load failed and nothing is listed', async () => {
    listTickets.mockRejectedValue(new Error('down'));
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('error');
  });

  it('is empty with no tickets', async () => {
    listTickets.mockResolvedValue([]);
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('empty');
  });

  it('is ready with tickets', async () => {
    listTickets.mockResolvedValue([{ code: 'A-1', title: 'One', column: 'todo' }]);
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('ready');
  });

  it('starts ready on a return visit with tickets loaded', async () => {
    listTickets.mockResolvedValue([]);
    const page = await mount(async () => {
      const { useBoard } = await import('@/composables/useBoard.js');
      useBoard().tickets.value = [{ code: 'A-1', title: 'One', column: 'todo' }];
    });
    expect(page.state.value).toBe('ready');
  });
});
