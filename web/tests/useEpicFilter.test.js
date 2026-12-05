// @vitest-environment happy-dom
import { nextTick, ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';

const ticket = (code, extra = {}) => ({ code, title: code, column: 'todo', ...extra });
const E1 = ticket('E-1', { type: 'epic', title: 'Title one', column: 'done', rank: 1024 });
const E2 = ticket('E-2', { type: 'epic', title: 'Title two', rank: 2048 });
const TASK = ticket('A-1', { type: 'task' });

// A fresh copy of the modules each time, since the epics are shared state.
async function load(tickets, chosen = []) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useTicketView } = await import('@/composables/useTicketView.js');
  useMeta().meta.value = {
    dir: '/w',
    columns: [{ name: 'todo' }, { name: 'in-progress' }, { name: 'done', resolved: true }],
  };
  useBoard().tickets.value = tickets;
  const { useEpicFilter } = await import('@/composables/useEpicFilter.js');
  return { ...useEpicFilter(chosen), NONE: useTicketView().NONE, board: useBoard() };
}

describe('useEpicFilter', () => {
  it('lists the open epics, then the resolved ones, each as code and title, then the pinned No epic', async () => {
    const { menu, NONE } = await load([TASK, E1, E2], ['E-1']);
    expect(menu.value.options).toEqual([
      { value: 'E-2', label: 'E-2 Title two', type: 'epic', resolved: false },
      { value: 'E-1', label: 'E-1 Title one', type: 'epic', resolved: true },
      { value: NONE, label: 'No epic', pinned: true },
    ]);
  });

  it('lists a chosen code no epic has by its code', async () => {
    const { menu, NONE } = await load([TASK, E1, E2], ['E-9']);
    expect(menu.value.options).toEqual([
      { value: 'E-2', label: 'E-2 Title two', type: 'epic', resolved: false },
      { value: 'E-1', label: 'E-1 Title one', type: 'epic', resolved: true },
      { value: 'E-9', label: 'E-9' },
      { value: NONE, label: 'No epic', pinned: true },
    ]);
    expect(menu.value.options.some((o) => o.label === 'No epics')).toBe(false);
    const none = await load([TASK], ['E-9']);
    expect(none.menu.value.options).toEqual([
      { value: 'E-9', label: 'E-9' },
      { value: none.NONE, label: 'No epic', pinned: true },
    ]);
  });

  it('lists nothing when there is no epic and no chosen code', async () => {
    const { menu } = await load([TASK]);
    expect(menu.value.options).toEqual([]);
  });

  it('keeps No epic listed while it is chosen', async () => {
    const probe = await load([TASK]);
    const { menu, NONE } = await load([TASK], [probe.NONE]);
    expect(menu.value.options).toEqual([{ value: NONE, label: 'No epic', pinned: true }]);
  });

  it('names the menu Epic with the key epic', async () => {
    const { menu } = await load([E2]);
    expect(menu.value.key).toBe('epic');
    expect(menu.value.label).toBe('Epic');
  });

  it('follows the tickets', async () => {
    const { menu, board } = await load([TASK]);
    expect(menu.value.options).toEqual([]);
    board.tickets.value = [TASK, E2];
    await nextTick();
    expect(menu.value.options.map((o) => o.value)).toContain('E-2');
  });

  it('reads a getter and a ref for the chosen codes', async () => {
    const chosen = ref([]);
    vi.resetModules();
    const { useBoard } = await import('@/composables/useBoard.js');
    useBoard().tickets.value = [TASK];
    const { useEpicFilter } = await import('@/composables/useEpicFilter.js');
    const fromRef = useEpicFilter(chosen);
    const fromGetter = useEpicFilter(() => chosen.value);
    expect(fromRef.menu.value.options).toEqual([]);
    chosen.value = ['E-9'];
    expect(fromRef.menu.value.options.map((o) => o.value)).toContain('E-9');
    expect(fromGetter.menu.value.options.map((o) => o.value)).toContain('E-9');
  });
});
