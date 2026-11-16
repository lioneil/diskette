// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const COLUMNS = [{ name: 'todo' }, { name: 'done', resolved: true }];
const epic = (code, extra = {}) => ({ code, title: `Epic ${code}`, column: 'todo', type: 'epic', ...extra });

let nav;
let epics;
let root;

// Fresh modules each time, since the remembered epic and the expanded epics are module state.
async function load() {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/work/a', columns: COLUMNS };
  useSprints().sprints.value = [];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = [
    epic('E-1', { rank: 1 }),
    epic('E-2', { rank: 2 }),
    epic('E-3', { rank: 3 }),
    epic('E-9', { rank: 4, column: 'done' }),
  ];
  await nextTick();
  epics = (await import('@/composables/usePlanningEpics.js')).usePlanningEpics();
  epics.toggleDone();
  nav = (await import('@/composables/usePlanningEpicsNavigation.js')).usePlanningEpicsNavigation();
}

// A tree of epic items, each with a head, a funnel and its ticket lines.
const tree = (items) => {
  const list = document.createElement('div');
  list.setAttribute('role', 'tree');
  for (const [code, lines] of items) {
    const item = document.createElement('div');
    item.setAttribute('data-epic-item', code);
    const head = document.createElement('button');
    head.setAttribute('data-epic', code);
    const pick = document.createElement('button');
    pick.setAttribute('data-epic-pick', '');
    item.append(head, pick);
    for (const line of lines) {
      const el = document.createElement('button');
      el.setAttribute('data-epic-ticket', line);
      item.append(el);
    }
    list.append(item);
  }
  return list;
};

const head = (code) => root.querySelector(`[data-epic="${code}"]`);
const line = (code) => root.querySelector(`[data-epic-ticket="${code}"]`);
const pick = (code) => root.querySelector(`[data-epic-item="${code}"] [data-epic-pick]`);

// Presses a key on an element and returns the event.
function press(el, key, init = {}) {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  return e;
}

describe('the keyboard handling of the epics tree', () => {
  beforeEach(async () => {
    await load();
    root = document.createElement('div');
    root.append(
      tree([
        ['E-1', ['t1', 't2']],
        ['E-2', ['t3']],
      ]),
      tree([['E-9', []]]),
      tree([['E-3', []]]),
    );
    root.addEventListener('keydown', nav.onKeydown);
    root.addEventListener('focusin', nav.onFocusin);
    document.body.append(root);
  });

  afterEach(() => root.remove());

  it('moves among the epics of one list and stops at the ends', () => {
    head('E-1').focus();
    expect(press(head('E-1'), 'ArrowUp').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(head('E-1'));
    press(head('E-1'), 'ArrowDown');
    expect(document.activeElement).toBe(head('E-2'));
    press(head('E-2'), 'ArrowDown');
    expect(document.activeElement).toBe(head('E-2'));
    press(head('E-2'), 'ArrowUp');
    expect(document.activeElement).toBe(head('E-1'));
  });

  it('Home and End go to the first and last epic', () => {
    head('E-1').focus();
    press(head('E-1'), 'End');
    expect(document.activeElement).toBe(head('E-2'));
    press(head('E-2'), 'Home');
    expect(document.activeElement).toBe(head('E-1'));
  });

  it('never crosses into the other list', () => {
    head('E-2').focus();
    press(head('E-2'), 'ArrowDown');
    expect(document.activeElement).toBe(head('E-2'));
    press(head('E-2'), 'End');
    expect(document.activeElement).toBe(head('E-2'));
  });

  it('Down and Up on a line move among the lines of its own epic', () => {
    line('t2').focus();
    press(line('t2'), 'ArrowDown');
    expect(document.activeElement).toBe(line('t2'));
    press(line('t2'), 'ArrowUp');
    expect(document.activeElement).toBe(line('t1'));
    press(line('t1'), 'ArrowUp');
    expect(document.activeElement).toBe(line('t1'));
    press(line('t1'), 'ArrowDown');
    expect(document.activeElement).toBe(line('t2'));
    press(line('t2'), 'Home');
    expect(document.activeElement).toBe(line('t1'));
    press(line('t1'), 'End');
    expect(document.activeElement).toBe(line('t2'));
    line('t3').focus();
    press(line('t3'), 'ArrowUp');
    expect(document.activeElement).toBe(line('t3'));
  });

  it('Enter expands a collapsed epic and focuses its first line', async () => {
    head('E-1').focus();
    expect(epics.isExpanded('E-1')).toBe(false);
    expect(press(head('E-1'), 'Enter').defaultPrevented).toBe(true);
    expect(epics.isExpanded('E-1')).toBe(true);
    await nextTick();
    expect(document.activeElement).toBe(line('t1'));
  });

  it('Right on an expanded epic focuses its first line', () => {
    epics.expand('E-2');
    head('E-2').focus();
    press(head('E-2'), 'ArrowRight');
    expect(document.activeElement).toBe(line('t3'));
  });

  it('keeps focus on an epic with no line', async () => {
    head('E-3').focus();
    press(head('E-3'), 'Enter');
    expect(epics.isExpanded('E-3')).toBe(true);
    await nextTick();
    expect(document.activeElement).toBe(head('E-3'));
    press(head('E-3'), 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(head('E-3'));
  });

  it('Left on a line focuses its epic', () => {
    line('t3').focus();
    expect(press(line('t3'), 'ArrowLeft').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(head('E-2'));
  });

  it('Left collapses an expanded epic and does nothing on a collapsed one', () => {
    epics.expand('E-1');
    head('E-1').focus();
    press(head('E-1'), 'ArrowLeft');
    expect(epics.isExpanded('E-1')).toBe(false);
    expect(document.activeElement).toBe(head('E-1'));
    press(head('E-1'), 'ArrowLeft');
    expect(epics.isExpanded('E-1')).toBe(false);
    expect(document.activeElement).toBe(head('E-1'));
  });

  it('Enter on a line clicks it', () => {
    const clicked = vi.fn();
    line('t2').addEventListener('click', clicked);
    line('t2').focus();
    expect(press(line('t2'), 'Enter').defaultPrevented).toBe(true);
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('leaves keys from the funnel and keys with a modifier alone', () => {
    pick('E-1').focus();
    expect(press(pick('E-1'), 'ArrowDown').defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(pick('E-1'));
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { shiftKey: true }]) {
      expect(press(head('E-1'), 'ArrowDown', init).defaultPrevented).toBe(false);
      expect(press(line('t1'), 'ArrowDown', init).defaultPrevented).toBe(false);
    }
    expect(press(head('E-1'), 'a').defaultPrevented).toBe(false);
  });

  it('takes Tab on one epic: the last one focused while visible, else the first', async () => {
    expect(nav.isTabbable('E-1')).toBe(true);
    expect(nav.isTabbable('E-2')).toBe(false);
    head('E-2').focus();
    expect(nav.isTabbable('E-2')).toBe(true);
    expect(nav.isTabbable('E-1')).toBe(false);
    epics.text.value = 'Epic E-1';
    await nextTick();
    expect(epics.visibleCodes.value).not.toContain('E-2');
    expect(nav.isTabbable('E-1')).toBe(true);
  });
});
