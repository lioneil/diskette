// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMeta } from '@/composables/useMeta.js';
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
const live = { hold: vi.fn(), release: vi.fn() };
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => live }));

const card = (code, rank) => ({ code, title: code, column: 'todo', type: 'task', priority: 'Medium', rank });
const mountSortable = (list) => {
  const app = createApp({
    setup() {
      useLaneSortable(() => list);
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  return app;
};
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

  it('says Switch to Board order to reorder while sprints are off', async () => {
    useMeta().meta.value = { ...useMeta().meta.value, sprints: false };
    useBoardView().sort.field = 'priority';
    useBoard().tickets.value = [card('A', 1024), card('B', 2048)];
    const list = document.createElement('div');
    list.dataset.column = 'todo';
    document.body.append(list);
    mountSortable(list);
    const item = list.appendChild(document.createElement('div'));
    created[0].options.onEnd({ item, from: list, to: list, oldIndex: 1, newIndex: 0 });
    await settle();
    useBoardView().sort.field = 'manual';
    expect(useToast().toasts.value.map((t) => t.message)).toContain('Switch to Board order to reorder');
    useMeta().meta.value = { ...useMeta().meta.value, sprints: true };
  });

  it('says Switch to Planning order to reorder', async () => {
    useBoardView().sort.field = 'priority';
    useBoard().tickets.value = [card('A', 1024), card('B', 2048)];
    const list = document.createElement('div');
    list.dataset.column = 'todo';
    document.body.append(list);
    mountSortable(list);
    const item = list.appendChild(document.createElement('div'));
    created[0].options.onEnd({ item, from: list, to: list, oldIndex: 1, newIndex: 0 });
    await settle();
    useBoardView().sort.field = 'manual';
    expect(useToast().toasts.value.map((t) => t.message)).toContain('Switch to Planning order to reorder');
    expect(writes.move).not.toHaveBeenCalled();
  });
});

describe('a drag of an epic card', () => {
  const listOf = (column, ...codes) => {
    const list = document.createElement('div');
    list.dataset.column = column;
    for (const code of codes) {
      const el = document.createElement('div');
      el.dataset.code = code;
      list.append(el);
    }
    return list;
  };

  // Mounts a sortable on a board where epic E has a ticket in todo, so E follows todo. Returns the lanes and cards.
  const setup = () => {
    created.length = 0;
    vi.clearAllMocks();
    useToast().toasts.value = [];
    useMeta().meta.value = { dir: '/work/a', columns: [{ name: 'todo' }, { name: 'done', resolved: true }] };
    useBoard().tickets.value = [
      { code: 'E', column: 'todo', type: 'epic' },
      { code: 'T', column: 'todo', type: 'task', parent: 'E' },
      { code: 'F', column: 'todo', type: 'feature' },
    ];
    const todo = listOf('todo', 'E', 'F');
    const done = listOf('done');
    mountSortable(todo);
    const [cardE, cardF] = todo.children;
    return { todo, done, cardE, cardF, options: created[0].options };
  };
  const toasts = () => useToast().toasts.value.filter((t) => t.message === 'E follows its tickets');

  it('refuses a lane its tickets do not give and toasts once per drag', () => {
    const { todo, done, cardE, options } = setup();
    expect(options.onMove({ from: todo, to: done, dragged: cardE })).toBe(false);
    expect(options.onMove({ from: todo, to: done, dragged: cardE })).toBe(false);
    expect(toasts()).toHaveLength(1);
    options.onStart({ item: cardE });
    expect(options.onMove({ from: todo, to: done, dragged: cardE })).toBe(false);
    expect(toasts()).toHaveLength(2);
  });

  it('keeps its place when a refused drag ends in its own lane', async () => {
    const { todo, done, cardE, options } = setup();
    options.onStart({ item: cardE });
    expect(options.onMove({ from: todo, to: done, dragged: cardE })).toBe(false);
    options.onEnd({ item: cardE, from: todo, to: todo, oldIndex: 0, newIndex: 1 });
    await settle();
    expect(writes.move).not.toHaveBeenCalled();
    expect(useToast().toasts.value).toHaveLength(1);
  });

  it('still reorders within its lane when the drag never reached another lane', async () => {
    const { todo, cardE, options } = setup();
    options.onStart({ item: cardE });
    expect(options.onMove({ from: todo, to: todo, dragged: cardE })).toBe(true);
    todo.append(cardE);
    options.onEnd({ item: cardE, from: todo, to: todo, oldIndex: 0, newIndex: 1 });
    await settle();
    expect(writes.move).toHaveBeenCalledWith('E', 'todo', expect.any(Number));
  });

  it('allows its own lane, a move within a lane and a card that is not an epic', () => {
    const { todo, done, cardE, cardF, options } = setup();
    expect(options.onMove({ from: done, to: todo, dragged: cardE })).toBe(true);
    expect(options.onMove({ from: todo, to: todo, dragged: cardE })).toBe(true);
    expect(options.onMove({ from: todo, to: done, dragged: cardF })).toBe(true);
    expect(toasts()).toHaveLength(0);
  });
});

describe('the live update hold of a drag', () => {
  beforeEach(() => {
    created.length = 0;
    vi.clearAllMocks();
    useMeta().meta.value = { dir: '/work/a', columns: [{ name: 'todo' }] };
    useBoard().tickets.value = [card('A', 1024), card('B', 2048)];
  });

  it('releases the hold once when a drop settles', async () => {
    const list = document.createElement('div');
    list.dataset.column = 'todo';
    for (const code of ['A', 'B']) {
      const el = document.createElement('div');
      el.dataset.code = code;
      list.append(el);
    }
    mountSortable(list);
    const [item] = list.children;
    created[0].options.onStart({ item });
    list.append(item);
    created[0].options.onEnd({ item, from: list, to: list, oldIndex: 0, newIndex: 1 });
    await settle();
    expect(live.hold).toHaveBeenCalledTimes(1);
    expect(live.release).toHaveBeenCalledTimes(1);
  });

  it('releases the hold once when the lane unmounts during a drag', () => {
    const list = document.createElement('div');
    list.dataset.column = 'todo';
    const el = document.createElement('div');
    el.dataset.code = 'A';
    list.append(el);
    const app = mountSortable(list);
    created[0].options.onStart({ item: el });
    app.unmount();
    expect(live.hold).toHaveBeenCalledTimes(1);
    expect(live.release).toHaveBeenCalledTimes(1);
  });
});

describe('the touch drag options', () => {
  it('waits 150 ms and then 10 px of touch movement before a drag starts', () => {
    created.length = 0;
    mountSortable(document.createElement('div'));
    expect(created[0].options).toMatchObject({ delay: 150, delayOnTouchOnly: true, fallbackTolerance: 10 });
  });
});
