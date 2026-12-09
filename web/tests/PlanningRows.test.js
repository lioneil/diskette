// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PlanningRows from '@/components/planning/PlanningRows.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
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
const moves = new Proxy({ moveToGroup: vi.fn(), reorder: vi.fn() }, { get: (t, k) => t[k] ?? vi.fn() });
vi.mock('@/composables/usePlanningRowMoves.js', () => ({ usePlanningRowMoves: () => moves }));

vi.mock('@/composables/useTicketRoute.js', () => ({
  useTicketRoute: () => ({ code: ref(''), open: () => {}, close: () => {} }),
}));

const columns = [{ name: 'todo' }, { name: 'done', resolved: true }];
const ticket = (code, column = 'todo', sprint = 'SPRINT-0002') => ({
  code,
  title: code,
  column,
  sprint,
  type: 'task',
  priority: 'Medium',
});

let app;
let items;
let root;

function mountRows(codes, { doneFrom = -1, list = 'main' } = {}) {
  items = ref(codes.map((c) => ticket(c)));
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({
    render: () =>
      h(PlanningRows, {
        id: 'rows',
        items: items.value,
        empty: 'None',
        group: 'SPRINT-0002',
        draggable: true,
        doneFrom,
        list,
      }),
  });
  app.mount(root);
}

const codesIn = (list) => [...list.querySelectorAll('li[data-code]')].map((li) => li.dataset.code);
const settle = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
  created.length = 0;
  vi.clearAllMocks();
  useMeta().meta.value = { columns, can_write: true };
  useSprints().sprints.value = [
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
  ];
  useBoard().tickets.value = [ticket('A'), ticket('B'), ticket('C'), ticket('D')];
  usePlanningView().sort.doneLast = false;
});
afterEach(() => {
  app?.unmount();
  document.body.innerHTML = '';
});

describe('a drop through the rendered rows', () => {
  it('leaves no row listed twice when the row moves to another list', async () => {
    mountRows(['A', 'B', 'C']);
    const list = root.querySelector('ul');
    const other = document.createElement('ul');
    other.dataset.group = 'SPRINT-0003';
    document.body.append(other);
    const item = list.querySelector('[data-code="B"]');
    other.append(item);
    created[0].options.onEnd({ item, from: list, to: other, oldIndex: 1, newIndex: 0 });
    await settle();
    items.value = items.value.filter((t) => t.code !== 'B');
    await nextTick();
    expect(codesIn(list)).toEqual(['A', 'C']);
    expect(codesIn(other)).toEqual([]);
  });

  it('leaves no row listed twice when the row moves inside its list and then leaves', async () => {
    mountRows(['A', 'B', 'C', 'D']);
    const list = root.querySelector('ul');
    const item = list.querySelector('[data-code="A"]');
    list.querySelector('[data-code="B"]').after(item);
    created[0].options.onEnd({ item, from: list, to: list, oldIndex: 0, newIndex: 1 });
    await settle();
    items.value = items.value.filter((t) => t.code !== 'A');
    await nextTick();
    expect(codesIn(list)).toEqual(['B', 'C', 'D']);
  });
});

describe('the row checkboxes', () => {
  const boxes = () => root.querySelectorAll('input[type="checkbox"]');

  it('draws one for each row of the main list for a writer', () => {
    mountRows(['A', 'B']);
    expect(boxes()).toHaveLength(2);
  });

  it('draws none for the rows of the closed list', () => {
    mountRows(['A', 'B'], { list: 'closed' });
    expect(boxes()).toHaveLength(0);
  });

  it('draws none for a viewer', async () => {
    useMeta().meta.value = { columns, can_write: false };
    mountRows(['A', 'B']);
    await nextTick();
    expect(boxes()).toHaveLength(0);
  });
});

describe('the Done line', () => {
  it('is one list item of its own with no code, hidden from a screen reader', async () => {
    mountRows(['A', 'B', 'C'], { doneFrom: 1 });
    const entries = [...root.querySelectorAll('ul > li')];
    expect(entries).toHaveLength(4);
    expect(entries[1].hasAttribute('data-code')).toBe(false);
    expect(entries[1].getAttribute('aria-hidden')).toBe('true');
    expect(entries[1].textContent).toContain('Done · 2');
  });
});
