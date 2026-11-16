// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const COLUMNS = [{ name: 'todo' }, { name: 'done', resolved: true }];
const epic = (code, extra = {}) => ({ code, title: `Epic ${code}`, column: 'todo', type: 'epic', ...extra });

let nav;
let epics;
let root;

// Fresh modules each time, since the remembered epic is module state.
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

// A list of epic items, each with its button.
const list = (codes) => {
  const el = document.createElement('ul');
  el.setAttribute('data-epic-list', '');
  for (const code of codes) {
    const item = document.createElement('li');
    item.setAttribute('data-epic-item', code);
    const button = document.createElement('button');
    button.setAttribute('data-epic', code);
    item.append(button);
    el.append(item);
  }
  return el;
};

const head = (code) => root.querySelector(`[data-epic="${code}"]`);

// Presses a key on an element and returns the event.
function press(el, key, init = {}) {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  return e;
}

describe('the keyboard handling of the epics list', () => {
  beforeEach(async () => {
    await load();
    root = document.createElement('div');
    root.append(list(['E-1', 'E-2']), list(['E-9']), list(['E-3']));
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

  it('leaves Enter, Space and the other keys to the button', () => {
    head('E-1').focus();
    for (const key of ['Enter', ' ', 'ArrowRight', 'ArrowLeft']) {
      expect(press(head('E-1'), key).defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(head('E-1'));
    }
  });

  it('leaves keys with a modifier alone', () => {
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { shiftKey: true }]) {
      expect(press(head('E-1'), 'ArrowDown', init).defaultPrevented).toBe(false);
    }
    expect(press(head('E-1'), 'a').defaultPrevented).toBe(false);
  });

  it('takes Tab on one epic per list: the last one focused in it while shown, else its first', async () => {
    expect(nav.isTabbable('E-1')).toBe(true);
    expect(nav.isTabbable('E-2')).toBe(false);
    expect(nav.isTabbable('E-9')).toBe(true);
    head('E-2').focus();
    expect(nav.isTabbable('E-2')).toBe(true);
    expect(nav.isTabbable('E-1')).toBe(false);
    expect(nav.isTabbable('E-9')).toBe(true);
    head('E-9').focus();
    expect(nav.isTabbable('E-9')).toBe(true);
    expect(nav.isTabbable('E-2')).toBe(true);
    expect(nav.isTabbable('E-3')).toBe(false);
  });

  it('keeps the done list out of Tab while it is hidden', async () => {
    head('E-9').focus();
    epics.toggleDone();
    await nextTick();
    expect(epics.visibleCodes.value).not.toContain('E-9');
    expect(nav.isTabbable('E-9')).toBe(false);
    expect(nav.isTabbable('E-1')).toBe(true);
  });
});
