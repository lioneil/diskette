// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useLaneSortable } from '@/composables/useLaneSortable.js';
import { useToast } from '@/composables/useToast.js';

const created = [];
vi.mock('sortablejs', () => ({
  default: {
    create: vi.fn((el, options) => {
      const instance = { el, options, destroy: vi.fn(), option: vi.fn() };
      created.push(instance);
      return instance;
    }),
  },
}));
const writes = { move: vi.fn() };
vi.mock('@/composables/useTicketWrites.js', () => ({ useTicketWrites: () => writes }));
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => ({ hold: vi.fn(), release: vi.fn() }) }));

const card = (code, rank) => ({ code, title: code, column: 'todo', type: 'task', priority: 'Medium', rank });
const mountSortable = (list) =>
  createApp({
    setup() {
      useLaneSortable(() => list);
      return () => h('div');
    },
  }).mount(document.createElement('div'));
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('a drop in a lane', () => {
  beforeEach(() => {
    created.length = 0;
    vi.clearAllMocks();
  });

  it('reads its position from the lane in rank order', async () => {
    useBoard().tickets.value = [card('A', 3072), card('B', 1024), card('C', 2048)];
    const list = document.createElement('div');
    list.dataset.column = 'todo';
    for (const code of ['B', 'C', 'A']) {
      const el = document.createElement('div');
      el.setAttribute('role', 'listitem');
      el.dataset.code = code;
      list.append(el);
    }
    document.body.append(list);
    mountSortable(list);
    const item = list.children[2];
    list.insertBefore(item, list.children[0]);
    created[0].options.onEnd({ item, from: list, to: list, oldIndex: 2, newIndex: 0 });
    await settle();
    expect(writes.move).toHaveBeenCalledWith('A', 'todo', 0);
  });

  it('says Switch to Planning order to reorder', async () => {
    useBoardView().sort.field = 'priority';
    useBoard().tickets.value = [card('A', 1024), card('B', 2048)];
    const list = document.createElement('div');
    list.dataset.column = 'todo';
    document.body.append(list);
    mountSortable(list);
    created[0].options.onEnd({ item: document.createElement('div'), from: list, to: list, oldIndex: 1, newIndex: 0 });
    await settle();
    useBoardView().sort.field = 'manual';
    expect(useToast().toasts.value.map((t) => t.message)).toContain('Switch to Planning order to reorder');
    expect(writes.move).not.toHaveBeenCalled();
  });
});
