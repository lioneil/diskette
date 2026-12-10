// @vitest-environment happy-dom
import { createApp, h, nextTick, ref, toValue } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { usePlanningSortable } from '@/composables/usePlanningSortable.js';
import { useSprints } from '@/composables/useSprints.js';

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
const moves = { moveToGroup: vi.fn(), reorder: vi.fn() };
vi.mock('@/composables/usePlanningRowMoves.js', () => ({ usePlanningRowMoves: () => moves }));
const batch = vi.hoisted(() => ({ moveToPlace: vi.fn(), moveTo: vi.fn(), isBusy: null }));
vi.mock('@/composables/usePlanningBatchMoves.js', async () => {
  const { ref: make } = await import('vue');
  batch.isBusy = make(false);
  return { usePlanningBatchMoves: () => batch };
});
const live = { hold: vi.fn(), release: vi.fn() };
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => live }));

const columns = [{ name: 'backlog' }, { name: 'todo' }, { name: 'in-progress' }, { name: 'done', resolved: true }];
const ticket = (code, column, sprint = '') => ({ code, title: code, column, sprint, type: 'task', priority: 'Medium' });

function seed(canWrite = true) {
  useMeta().meta.value = { columns, can_write: canWrite };
  useSprints().sprints.value = [
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
    { code: 'SPRINT-0004', state: 'planned', name: 'Empty' },
  ];
  useBoard().tickets.value = [
    ticket('DEV-0001', 'todo', 'SPRINT-0002'),
    ticket('DEV-0002', 'todo', 'SPRINT-0002'),
    ticket('DEV-0003', 'in-progress', 'SPRINT-0002'),
    ticket('DEV-0004', 'done', 'SPRINT-0002'),
    ticket('DEV-0005', 'todo', 'SPRINT-0003'),
    ticket('DEV-0006', 'in-progress', 'SPRINT-0003'),
    ticket('DEV-0007', 'backlog'),
  ];
}

// A group's list with a row per code, as PlanningRows renders it.
function listOf(group, codes) {
  const ul = document.createElement('ul');
  ul.dataset.group = group;
  for (const code of codes) {
    const li = document.createElement('li');
    li.dataset.code = code;
    ul.append(li);
  }
  document.body.append(ul);
  return ul;
}

let app;
function mount(list, draggable = true) {
  app = createApp({
    setup() {
      usePlanningSortable(
        () => list,
        () => toValue(draggable),
      );
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  return created.at(-1);
}
const settle = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
  created.length = 0;
  vi.clearAllMocks();
  seed();
  usePlanningView().sort.doneLast = true;
  usePlanningView().sort.field = 'planning';
  usePlanningView().sort.direction = 'asc';
  usePlanningDrag().end();
  batch.isBusy.value = false;
  usePlanningSelection().clear();
});
afterEach(() => {
  app?.unmount();
  document.body.innerHTML = '';
});

describe('the Sortable options of a group list', () => {
  it('joins the planning group with a fallback drag, a touch delay and no put refusal', () => {
    const { options } = mount(listOf('SPRINT-0002', ['DEV-0001']));
    expect(options).toMatchObject({
      group: 'diskette-planning',
      draggable: '[data-code]',
      forceFallback: true,
      delay: 150,
      delayOnTouchOnly: true,
      disabled: false,
    });
    expect(options.group).not.toHaveProperty('put');
    expect(options.filter).toBe('[data-actions], [data-select]');
  });

  it('follows write access', async () => {
    const instance = mount(listOf('SPRINT-0002', ['DEV-0001']));
    useMeta().meta.value = { columns, can_write: false };
    await nextTick();
    expect(instance.option).toHaveBeenCalledWith('disabled', true);
  });

  it('is disabled while a batch moves the selection, and enabled after', async () => {
    const instance = mount(listOf('SPRINT-0002', ['DEV-0001']));
    batch.isBusy.value = true;
    await nextTick();
    expect(instance.option).toHaveBeenLastCalledWith('disabled', true);
    batch.isBusy.value = false;
    await nextTick();
    expect(instance.option).toHaveBeenLastCalledWith('disabled', false);
  });

  it('is disabled from the start for a reader', () => {
    seed(false);
    expect(mount(listOf('SPRINT-0002', ['DEV-0001'])).options.disabled).toBe(true);
  });

  it('makes no Sortable for a group that takes no drag', () => {
    mount(listOf('SPRINT-0001', ['DEV-0001']), false);
    expect(created).toEqual([]);
  });

  it('holds the live updates and starts the drag state', () => {
    const list = listOf('SPRINT-0002', ['DEV-0001']);
    const { options } = mount(list);
    options.onStart({ item: list.children[0], from: list });
    expect(live.hold).toHaveBeenCalled();
    expect(usePlanningDrag().drag.value).toEqual({
      code: 'DEV-0001',
      from: 'SPRINT-0002',
      to: 'SPRINT-0002',
      codes: ['DEV-0001'],
    });
  });
});

describe('dragging a selection', () => {
  const selectTwo = () => {
    const { toggle } = usePlanningSelection();
    toggle('DEV-0001');
    toggle('DEV-0003');
  };

  it('starts a selection drag from a selected row of a selection of two', () => {
    const list = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003']);
    const { options } = mount(list);
    selectTwo();
    options.onStart({ item: list.children[2], from: list });
    expect(usePlanningDrag().drag.value.codes).toEqual(['DEV-0001', 'DEV-0003']);
  });

  it('drags one code for an unselected row', () => {
    const list = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003']);
    const { options } = mount(list);
    selectTwo();
    options.onStart({ item: list.children[1], from: list });
    expect(usePlanningDrag().drag.value.codes).toEqual(['DEV-0002']);
  });

  it('counts the drop index among the unselected rows', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003']);
    const to = listOf('SPRINT-0003', ['DEV-0005', 'DEV-0006']);
    const { options } = mount(from);
    selectTwo();
    options.onStart({ item: from.children[0], from, oldIndex: 0 });
    // Two selected rows of the target list sit above the dropped node.
    const extra = ['DEV-0001', 'DEV-0003'].map((c) => {
      const li = document.createElement('li');
      li.dataset.code = c;
      return li;
    });
    const item = from.children[1];
    to.prepend(...extra);
    to.insertBefore(item, to.children[3]);
    options.onEnd({ item, from, to, oldIndex: 0, newIndex: 3 });
    await settle();
    expect(batch.moveToPlace).toHaveBeenCalledTimes(1);
    const [group, index, lead] = batch.moveToPlace.mock.calls[0];
    expect([group.code, index, lead]).toEqual(['SPRINT-0003', 1, 'DEV-0001']);
    expect(moves.moveToGroup).not.toHaveBeenCalled();
  });
});

describe('unmounting', () => {
  it('destroys its Sortable when the component unmounts', () => {
    const sortable = mount(listOf('backlog', ['DEV-0007']));
    app.unmount();
    expect(sortable.destroy).toHaveBeenCalledTimes(1);
  });
});

describe('where the drop line may go', () => {
  const target = () => listOf('SPRINT-0003', ['DEV-0005', 'DEV-0006']);
  const over = (options, to, dragged, related, willInsertAfter = false) =>
    options.onMove({ to, dragged, related, willInsertAfter });

  it('lets the line go to any row of the target list and reports the target group', () => {
    const to = target();
    const from = listOf('SPRINT-0002', ['DEV-0002']);
    const { options } = mount(from);
    usePlanningDrag().begin('DEV-0002', 'SPRINT-0002');
    expect(over(options, to, from.children[0], to.children[0])).toBe(true);
    expect(over(options, to, from.children[0], to.children[1])).toBe(true);
    expect(usePlanningDrag().drag.value.to).toBe('SPRINT-0003');
  });

  it('reports the target group for every move', () => {
    const other = listOf('SPRINT-0004', ['DEV-0001', 'DEV-0003']);
    const from = listOf('SPRINT-0002', ['DEV-0002']);
    const { options } = mount(from);
    usePlanningDrag().begin('DEV-0002', 'SPRINT-0002');
    expect(over(options, other, from.children[0], other.children[1])).toBe(true);
    expect(usePlanningDrag().drag.value.to).toBe('SPRINT-0004');
  });

  it('leaves the lifted clone in the source list out of the rows', () => {
    const from = listOf('SPRINT-0002', ['DEV-0003']);
    const clone = document.createElement('li');
    clone.dataset.code = 'DEV-0003';
    clone.className = 'planning-rows-lifted';
    from.append(clone);
    const { options } = mount(from);
    usePlanningDrag().begin('DEV-0003', 'SPRINT-0002');
    expect(over(options, from, from.children[0], from.children[0], true)).toBe(true);
  });

  it('accepts an empty list', () => {
    const to = listOf('SPRINT-0004', []);
    const from = listOf('SPRINT-0002', ['DEV-0001']);
    const { options } = mount(from);
    expect(over(options, to, from.children[0], to)).toBe(true);
  });
});

describe('a list that goes away during a drag', () => {
  it('ends the drag state and releases the live updates when its source list is destroyed', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001']);
    const on = ref(true);
    mount(from, on);
    usePlanningDrag().begin('DEV-0001', 'SPRINT-0002');
    on.value = false;
    await nextTick();
    expect(usePlanningDrag().drag.value).toBe(null);
    expect(live.release).toHaveBeenCalledTimes(1);
  });

  it('leaves a drag that started in another list alone', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001']);
    mount(from);
    usePlanningDrag().begin('DEV-0005', 'SPRINT-0003');
    app.unmount();
    app = null;
    expect(usePlanningDrag().drag.value).not.toBe(null);
    expect(live.release).not.toHaveBeenCalled();
  });
});

describe('the faded copy of the dragged row', () => {
  const codes = (list) => [...list.children].map((el) => el.dataset.code ?? 'copy');

  function started(codesIn = ['DEV-0001', 'DEV-0002', 'DEV-0003']) {
    const from = listOf('SPRINT-0002', codesIn);
    const button = document.createElement('button');
    button.id = 'row-button';
    from.children[1].append(button);
    from.children[1].dataset.column = 'todo';
    const { options } = mount(from);
    options.onStart({ item: from.children[1], from, oldIndex: 1 });
    return { from, options };
  }

  it('keeps the place of the row in its source list during the drag, with no code and out of reach', () => {
    const { from } = started();
    expect(codes(from)).toEqual(['DEV-0001', 'copy', 'DEV-0002', 'DEV-0003']);
    const copy = from.children[1];
    expect(copy.classList.contains('planning-rows-origin')).toBe(true);
    expect(copy.getAttribute('aria-hidden')).toBe('true');
    expect(copy.hasAttribute('inert')).toBe(true);
    expect(copy.dataset.column).toBeUndefined();
    expect(copy.querySelector('[id]')).toBe(null);
  });

  it('is gone after a drop, which is sent with the same arguments', async () => {
    const { from, options } = started();
    const to = listOf('SPRINT-0003', ['DEV-0005', 'DEV-0006']);
    const item = from.children[2];
    to.insertBefore(item, to.children[1]);
    options.onEnd({ item, from, to, oldIndex: 1, newIndex: 1 });
    await settle();
    expect(codes(from)).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003']);
    const [code, group, position] = moves.moveToGroup.mock.calls[0];
    expect([code, group.code, position]).toEqual(['DEV-0002', 'SPRINT-0003', 1]);
  });

  it('does not count in the index of a drop in its own list', async () => {
    const { from, options } = started();
    const item = from.children[2];
    options.onEnd({ item, from, to: from, oldIndex: 1, newIndex: 2 });
    await settle();
    expect(codes(from)).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003']);
    expect(moves.reorder).not.toHaveBeenCalled();
  });

  it('is gone when the list is destroyed in the middle of the drag', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002']);
    const on = ref(true);
    const { options } = mount(from, on);
    options.onStart({ item: from.children[1], from, oldIndex: 1 });
    expect(from.children.length).toBe(3);
    on.value = false;
    await nextTick();
    expect(codes(from)).toEqual(['DEV-0001', 'DEV-0002']);
    void options;
  });
});

describe('the end of a drag', () => {
  // Moves the row of code to index in list the way SortableJS does, and returns the end event.
  function dropped(from, to, code, index) {
    const item = from.querySelector(`[data-code="${code}"]`);
    const oldIndex = [...from.children].indexOf(item);
    to.insertBefore(item, to.children[index] ?? null);
    return { item, from, to, oldIndex, newIndex: [...to.children].indexOf(item) };
  }

  it('moves to another group with the position and puts the row back', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003']);
    const to = listOf('SPRINT-0003', ['DEV-0005', 'DEV-0006']);
    const { options } = mount(from);
    usePlanningDrag().begin('DEV-0002', 'SPRINT-0002');
    const e = dropped(from, to, 'DEV-0002', 1);
    options.onEnd(e);
    await settle();
    expect(moves.moveToGroup).toHaveBeenCalledTimes(1);
    const [code, group, position] = moves.moveToGroup.mock.calls[0];
    expect([code, group.code, position]).toEqual(['DEV-0002', 'SPRINT-0003', 1]);
    expect([...from.children].map((el) => el.dataset.code)).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003']);
    expect(to.children.length).toBe(2);
    expect(usePlanningDrag().drag.value).toBe(null);
  });

  it('takes a done ticket into the Backlog with its position', async () => {
    usePlanningView().sort.doneLast = false;
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0004']);
    const to = listOf('backlog', ['DEV-0007']);
    const { options } = mount(from);
    options.onEnd(dropped(from, to, 'DEV-0004', 1));
    await settle();
    const [code, group, position] = moves.moveToGroup.mock.calls[0];
    expect([code, group.code, position]).toEqual(['DEV-0004', 'backlog', 1]);
  });

  it('sends no position for a done ticket into the Backlog while Done last is on', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0004']);
    const to = listOf('backlog', ['DEV-0007']);
    const { options } = mount(from);
    options.onEnd(dropped(from, to, 'DEV-0004', 1));
    await settle();
    expect(moves.moveToGroup.mock.calls[0][2]).toBe(null);
  });

  it('sends no position into an empty group', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001']);
    const to = listOf('SPRINT-0004', []);
    const { options } = mount(from);
    options.onEnd(dropped(from, to, 'DEV-0001', 0));
    await settle();
    expect(moves.moveToGroup.mock.calls[0][2]).toBe(null);
  });

  it("sends the position among the list's rows for a drop in the source list, leaving the faded copy out of the count", async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003', 'DEV-0004']);
    const { options } = mount(from);
    options.onStart({ item: from.children[2], from, oldIndex: 2 });
    options.onEnd(dropped(from, from, 'DEV-0003', 0));
    await settle();
    expect(moves.reorder).toHaveBeenCalledWith('DEV-0003', 0);
    expect(moves.moveToGroup).not.toHaveBeenCalled();
  });

  it('sends the position for a drop across columns in the source list', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003', 'DEV-0004']);
    const { options } = mount(from);
    options.onEnd(dropped(from, from, 'DEV-0001', 3));
    await settle();
    expect(moves.reorder).toHaveBeenCalledWith('DEV-0001', 2);
  });

  it("reads a drop's place from the rank order of the group", async () => {
    const { tickets } = useBoard();
    tickets.value = tickets.value.map((t) => ({
      ...t,
      rank: { 'DEV-0001': 3072, 'DEV-0002': 1024, 'DEV-0003': 2048 }[t.code],
    }));
    const from = listOf('SPRINT-0002', ['DEV-0002', 'DEV-0003', 'DEV-0001', 'DEV-0004']);
    const { options } = mount(from);
    options.onEnd(dropped(from, from, 'DEV-0001', 2));
    await settle();
    expect(moves.reorder).not.toHaveBeenCalled();
    options.onEnd(dropped(from, from, 'DEV-0001', 0));
    await settle();
    expect(moves.reorder).toHaveBeenCalledWith('DEV-0001', 0);
  });

  it('sends no write for the only done row dropped among open rows', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003', 'DEV-0004']);
    const { options } = mount(from);
    options.onEnd(dropped(from, from, 'DEV-0004', 0));
    await settle();
    expect(moves.reorder).not.toHaveBeenCalled();
  });

  it('sends no write for the only open row dropped among done rows', async () => {
    const { tickets } = useBoard();
    tickets.value = tickets.value.map((t) =>
      ['DEV-0002', 'DEV-0003'].includes(t.code) ? { ...t, column: 'done' } : t,
    );
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003', 'DEV-0004']);
    const { options } = mount(from);
    options.onEnd(dropped(from, from, 'DEV-0001', 3));
    await settle();
    expect(moves.reorder).not.toHaveBeenCalled();
  });

  it('sends nothing for the same place and still releases the live updates', async () => {
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002']);
    const { options } = mount(from);
    options.onEnd({ item: from.children[0], from, to: from, oldIndex: 0, newIndex: 0 });
    await settle();
    expect(moves.reorder).not.toHaveBeenCalled();
    expect(moves.moveToGroup).not.toHaveBeenCalled();
    expect(live.release).toHaveBeenCalledTimes(1);
  });

  it('releases the live updates after the save is answered', async () => {
    let finish;
    moves.moveToGroup.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const from = listOf('SPRINT-0002', ['DEV-0001']);
    const to = listOf('SPRINT-0004', []);
    const { options } = mount(from);
    options.onEnd(dropped(from, to, 'DEV-0001', 0));
    await settle();
    expect(live.release).not.toHaveBeenCalled();
    finish();
    await settle();
    expect(live.release).toHaveBeenCalledTimes(1);
  });

  it('releases the live updates when the move fails', async () => {
    moves.moveToGroup.mockRejectedValue(new Error('down'));
    const from = listOf('SPRINT-0002', ['DEV-0001']);
    const to = listOf('SPRINT-0004', []);
    const { options } = mount(from);
    options.onEnd(dropped(from, to, 'DEV-0001', 0));
    await settle();
    expect(live.release).toHaveBeenCalledTimes(1);
  });
});

describe('a drop under a filter', () => {
  // SPRINT-0002 holds DEV-0001 to DEV-0004 in that order; the filter shows DEV-0002 and DEV-0003.
  async function filtered() {
    for (const t of useBoard().tickets.value) t.title = ['DEV-0002', 'DEV-0003'].includes(t.code) ? 'Cart' : 'Other';
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    usePlanningFilter().text.value = 'cart';
    return usePlanningFilter;
  }
  const end = async (from, to, code, index) => {
    const { options } = mount(from);
    const item = from.querySelector(`[data-code="${code}"]`);
    const oldIndex = [...from.children].indexOf(item);
    to.insertBefore(item, to.children[index] ?? null);
    options.onEnd({ item, from, to, oldIndex, newIndex: index });
    await settle();
  };

  afterEach(async () => {
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    usePlanningFilter().text.value = '';
  });

  it('places a drop among the shown rows in the whole group', async () => {
    await filtered();
    const from = listOf('SPRINT-0002', ['DEV-0002', 'DEV-0003']);
    await end(from, from, 'DEV-0003', 0);
    expect(moves.reorder).toHaveBeenCalledWith('DEV-0003', 1);
  });

  it('makes no write for a drop back in place', async () => {
    await filtered();
    const from = listOf('SPRINT-0002', ['DEV-0002', 'DEV-0003']);
    await end(from, from, 'DEV-0003', 1);
    expect(moves.reorder).not.toHaveBeenCalled();
    expect(moves.moveToGroup).not.toHaveBeenCalled();
  });

  it('sends no position into a group that shows no other row', async () => {
    await filtered();
    const from = listOf('SPRINT-0002', ['DEV-0002', 'DEV-0003']);
    const to = listOf('backlog', []);
    await end(from, to, 'DEV-0002', 0);
    expect(moves.moveToGroup.mock.calls[0][2]).toBe(null);
  });
});

describe('a sorted view', () => {
  const sorted = () => usePlanningView().pickSort('priority');

  it('creates the list with sort off while sorted', () => {
    sorted();
    expect(mount(listOf('SPRINT-0002', ['DEV-0001'])).options.sort).toBe(false);
  });

  it('turns sort back on when the order goes back to planning', async () => {
    sorted();
    const instance = mount(listOf('SPRINT-0002', ['DEV-0001']));
    usePlanningView().pickSort('planning');
    await nextTick();
    expect(instance.option).toHaveBeenCalledWith('sort', true);
  });

  it('sends no position for a sorted drop on another group', async () => {
    sorted();
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002']);
    const to = listOf('backlog', ['DEV-0007']);
    const { options } = mount(from);
    const item = from.children[1];
    to.insertBefore(item, null);
    options.onEnd({ item, from, to, oldIndex: 1, newIndex: 1 });
    await settle();
    const [code, group, position] = moves.moveToGroup.mock.calls[0];
    expect([code, group.code, position]).toEqual(['DEV-0002', 'backlog', null]);
  });

  it('ignores a sorted drop in the same group', async () => {
    sorted();
    const from = listOf('SPRINT-0002', ['DEV-0001', 'DEV-0002', 'DEV-0003']);
    const { options } = mount(from);
    const item = from.children[0];
    from.insertBefore(item, null);
    options.onEnd({ item, from, to: from, oldIndex: 0, newIndex: 2 });
    await settle();
    expect(moves.reorder).not.toHaveBeenCalled();
  });

  it('announces why a sorted drag cannot reorder', () => {
    sorted();
    const from = listOf('SPRINT-0002', ['DEV-0001']);
    const { options } = mount(from);
    options.onStart({ item: from.children[0], from, oldIndex: 0 });
    return nextTick().then(() => {
      expect(useAnnounce().message.value).toBe('Sorted by Priority. Drop the ticket on another group to move it.');
    });
  });
});
