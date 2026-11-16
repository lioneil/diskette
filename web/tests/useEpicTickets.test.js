// @vitest-environment happy-dom
import { ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';

async function load(tickets = [], code = () => 'E-1') {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useEpicTickets } = await import('@/composables/useEpicTickets.js');
  useMeta().meta.value = {
    dir: '/work/a',
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }, { name: 'archived', resolved: true, hidden: true }],
  };
  const board = useBoard();
  board.tickets.value = tickets;
  return { ...useEpicTickets(code), board };
}

const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  parent: 'E-1',
  ...extra,
});

const codes = (rows) => rows.map((t) => t.code);

// A list of buttons as the section draws it, attached so focus works.
const build = (names) => {
  const list = document.createElement('ul');
  list.setAttribute('data-epic-ticket-list', '');
  for (const name of names) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.setAttribute('data-epic-ticket', name);
    li.append(button);
    list.append(li);
  }
  document.body.replaceChildren(list);
  return [...list.querySelectorAll('button')];
};

const press = (el, key, init = {}) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  return { e, handled: el.dispatchEvent(e) };
};

describe('the rows of an epic', () => {
  it('lists the open tickets, then the done ones, each in planning order', async () => {
    const { rows } = await load([
      ticket('T-1', { rank: 1 }),
      ticket('T-2', { rank: 2, column: 'done' }),
      ticket('T-3', { rank: 3 }),
      ticket('T-4', { rank: 4, column: 'done' }),
    ]);
    expect(codes(rows.value)).toEqual(['T-1', 'T-3', 'T-2', 'T-4']);
  });

  it("counts only the epic's own tickets and leaves out a hidden column", async () => {
    const { rows, total } = await load([
      ticket('T-1'),
      ticket('T-2', { parent: 'E-2' }),
      ticket('T-3', { column: 'archived' }),
      ticket('T-4', { parent: undefined }),
    ]);
    expect(codes(rows.value)).toEqual(['T-1']);
    expect(total.value).toBe(1);
  });

  it('marks a ticket in a resolved column as done', async () => {
    const { isDone } = await load();
    expect(isDone(ticket('T-1', { column: 'done' }))).toBe(true);
    expect(isDone(ticket('T-2'))).toBe(false);
  });

  it("reads the progress line with the epic's own numbers", async () => {
    const open = [3, 3, 10].map((points, i) => ticket(`O-${i}`, { points }));
    const done = [5, 5, 3, 0].map((points, i) => ticket(`D-${i}`, { points, column: 'done' }));
    const { line, percent, total } = await load([...open, ...done, ticket('X-1', { parent: 'E-2', points: 8 })]);
    expect(line.value).toBe('4 of 7 tickets done, 13 of 29 points');
    expect(total.value).toBe(7);
    expect(percent.value).toBe(57);
  });

  it('uses the singular for 1 and the plural for 0', async () => {
    const one = await load([ticket('T-1', { column: 'done', points: 1 })]);
    expect(one.line.value).toBe('1 of 1 ticket done, 1 of 1 point');
    const none = await load([]);
    expect(none.line.value).toBe('0 of 0 tickets done, 0 of 0 points');
    expect(none.percent.value).toBe(0);
  });

  it('counts a ticket with no points as 0', async () => {
    const { line } = await load([ticket('T-1', { column: 'done' }), ticket('T-2', { points: 2 })]);
    expect(line.value).toBe('1 of 2 tickets done, 0 of 2 points');
  });

  it("follows a reload of the board and a change of the epic's code", async () => {
    const epic = ref('E-1');
    const { rows, line, board } = await load([ticket('T-1')], () => epic.value);
    expect(codes(rows.value)).toEqual(['T-1']);
    board.tickets.value = [ticket('T-1'), ticket('T-2', { column: 'done' })];
    expect(codes(rows.value)).toEqual(['T-1', 'T-2']);
    expect(line.value).toBe('1 of 2 tickets done, 0 of 0 points');
    board.tickets.value = [ticket('T-1'), ticket('T-9', { parent: 'E-2' })];
    epic.value = 'E-2';
    expect(codes(rows.value)).toEqual(['T-9']);
    expect(line.value).toBe('0 of 1 ticket done, 0 of 0 points');
  });
});

describe('the Tab stop of the rows', () => {
  const three = [ticket('T-1', { rank: 1 }), ticket('T-2', { rank: 2 }), ticket('T-3', { rank: 3 })];
  const focusin = (onFocusin, el) => onFocusin({ target: el });

  it('takes Tab on the first row until another is focused, then on that row', async () => {
    const { isTabbable, onFocusin } = await load(three);
    const [, second] = build(['T-1', 'T-2', 'T-3']);
    expect(three.map((t) => isTabbable(t.code))).toEqual([true, false, false]);
    focusin(onFocusin, second);
    expect(three.map((t) => isTabbable(t.code))).toEqual([false, true, false]);
  });

  it('remembers the row that contains the focused element', async () => {
    const { isTabbable, onFocusin } = await load(three);
    const [, , third] = build(['T-1', 'T-2', 'T-3']);
    const inner = document.createElement('span');
    third.append(inner);
    focusin(onFocusin, inner);
    expect(isTabbable('T-3')).toBe(true);
  });

  it('ignores focus outside a row', async () => {
    const { isTabbable, onFocusin } = await load(three);
    build(['T-1']);
    focusin(onFocusin, document.createElement('div'));
    expect(isTabbable('T-1')).toBe(true);
  });

  it('hands Tab back to the first row when the focused row leaves the list', async () => {
    const { isTabbable, onFocusin, board } = await load(three);
    const [, , third] = build(['T-1', 'T-2', 'T-3']);
    focusin(onFocusin, third);
    expect(isTabbable('T-3')).toBe(true);
    board.tickets.value = [three[0], three[1], { ...three[2], column: 'archived' }];
    expect(isTabbable('T-3')).toBe(false);
    expect(isTabbable('T-1')).toBe(true);
  });

  it('has no Tab stop for an epic with no rows', async () => {
    const { isTabbable } = await load([]);
    expect(isTabbable('T-1')).toBe(false);
  });
});

describe('the keys of the rows', () => {
  const setup = async () => {
    const handlers = await load([ticket('T-1'), ticket('T-2'), ticket('T-3')]);
    const buttons = build(['T-1', 'T-2', 'T-3']);
    buttons[0].closest('ul').addEventListener('keydown', handlers.onKeydown);
    return buttons;
  };

  it('moves with Down, Up, Home and End and stops at the ends', async () => {
    const [a, b, c] = await setup();
    const go = (from, key) => {
      from.focus();
      press(from, key);
      return document.activeElement;
    };
    expect(go(a, 'ArrowDown')).toBe(b);
    expect(go(b, 'ArrowDown')).toBe(c);
    expect(go(c, 'ArrowDown')).toBe(c);
    expect(go(c, 'ArrowUp')).toBe(b);
    expect(go(a, 'ArrowUp')).toBe(a);
    expect(go(b, 'End')).toBe(c);
    expect(go(b, 'Home')).toBe(a);
  });

  it('prevents the default of a move key', async () => {
    const [a] = await setup();
    expect(press(a, 'ArrowDown').handled).toBe(false);
  });

  it('leaves Enter, Space and Tab to the button', async () => {
    const [a] = await setup();
    for (const key of ['Enter', ' ', 'Tab']) {
      expect(press(a, key).handled).toBe(true);
    }
  });

  it('ignores a move key held with Ctrl, Meta, Alt or Shift', async () => {
    const [a] = await setup();
    a.focus();
    for (const mod of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey']) {
      const { handled } = press(a, 'ArrowDown', { [mod]: true });
      expect(handled).toBe(true);
      expect(document.activeElement).toBe(a);
    }
  });

  it('ignores a key on an element that is not a row', async () => {
    const [a] = await setup();
    const other = document.createElement('span');
    a.closest('ul').append(other);
    expect(press(other, 'ArrowDown').handled).toBe(true);
  });
});
