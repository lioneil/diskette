// @vitest-environment happy-dom
import { createApp, h, nextTick, onMounted } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const listTickets = vi.fn();
const getMeta = vi.fn();
vi.mock('@/api/tickets.js', () => ({ listTickets: (...args) => listTickets(...args) }));
vi.mock('@/api/meta.js', () => ({ getMeta: (...args) => getMeta(...args) }));
vi.mock('@/composables/useLiveUpdates.js', async () => {
  const { ref } = await import('vue');
  return { useLiveUpdates: () => ({ pulse: ref(0) }) };
});

// Runs useTickets inside a mounted component that loads on mount, as the page does.
async function mount(before) {
  vi.resetModules();
  localStorage.clear();
  if (before) await before();
  const { useTickets } = await import('@/composables/useTickets.js');
  let result;
  createApp({
    setup() {
      result = useTickets();
      onMounted(result.reload);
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

  describe('with Show archived', () => {
    const hidden = { code: 'A-9', title: 'Old', column: 'archived' };

    // Answers the board's load and the archived fetch, which passes the all flag, with their own lists.
    const answer = ({ board, archive }) => listTickets.mockImplementation((column, all) => (all ? archive() : board()));

    const turnOn = async () => {
      const { useTicketsView } = await import('@/composables/useTicketsView.js');
      const view = useTicketsView();
      view.archived.value = true;
      await settle();
      return view;
    };

    it('leaves the empty state when the archived list has tickets, and returns to it with the switch off', async () => {
      answer({ board: () => Promise.resolve([]), archive: () => Promise.resolve([hidden]) });
      const page = await mount();
      await settle();
      expect(page.state.value).toBe('empty');
      const view = await turnOn();
      expect(page.state.value).toBe('ready');
      view.archived.value = false;
      await settle();
      expect(page.state.value).toBe('empty');
    });

    it('leaves the error state when the archived list loads, and keeps it when that fetch fails', async () => {
      answer({ board: () => Promise.reject(new Error('down')), archive: () => Promise.reject(new Error('down')) });
      const page = await mount();
      await settle();
      expect(page.state.value).toBe('error');
      const view = await turnOn();
      expect(page.state.value).toBe('error');
      answer({ board: () => Promise.reject(new Error('down')), archive: () => Promise.resolve([hidden]) });
      await view.retryArchive();
      expect(page.state.value).toBe('ready');
    });
  });
});
