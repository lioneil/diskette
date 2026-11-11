// @vitest-environment happy-dom
import { effectScope, nextTick, reactive, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTicketFields } from '@/composables/useTicketFields.js';

let scope;

// The drawer's chips as the fields composable finds them, by their data-field attribute.
function setup(fields, writes = { move() {}, setFields() {}, preview() {} }) {
  const ticket = reactive({
    code: 'DEV-0010',
    column: 'done',
    type: 'feature',
    priority: 'Medium',
    labels: [],
    ...fields,
  });
  document.body.innerHTML =
    '<div id="root"><button data-field="priority">Medium</button><button data-field="points">Points</button>' +
    '<button data-field="due">Due</button><button data-field="labels">Labels</button></div>';
  const els = { root: ref(document.getElementById('root')), pop: ref(null) };
  const made = scope.run(() => useTicketFields(() => ticket, writes, els));
  return Object.assign(made, { ticket });
}

// The frame callbacks the composable asked for, run by hand as the browser does after a scroll's event.
const frames = [];
beforeEach(() => {
  frames.length = 0;
  vi.stubGlobal('requestAnimationFrame', (fn) => frames.push(fn));
});
afterEach(() => vi.unstubAllGlobals());
const runFrames = () => frames.splice(0).forEach((fn) => fn());
// Opens a field and runs the frame it waits for.
const openNow = (fields, field) => {
  fields.openField(field);
  runFrames();
};

describe('opening a field from a drawer key', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    vi.restoreAllMocks();
  });

  it('clicks the chip of a menu field in the frame after the scroll', () => {
    const fields = setup({});
    const click = vi.spyOn(document.querySelector('[data-field="priority"]'), 'click');
    fields.openField('priority');
    expect(click).not.toHaveBeenCalled();
    runFrames();
    expect(click).toHaveBeenCalled();
  });

  it('opens the labels popover from the labels chip in the frame after the scroll', () => {
    const fields = setup({ labels: ['Quality-of-Life'] });
    fields.openField('labels');
    expect(fields.pop.value).toBe(null);
    runFrames();
    expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-field="labels"]') });
  });

  it('opens the labels popover from the empty labels chip in the frame after the scroll', () => {
    const fields = setup({});
    fields.openField('labels');
    runFrames();
    expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-field="labels"]') });
  });
});

describe('the popover fields', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    vi.restoreAllMocks();
  });

  it('gives the points, due date and labels chips with placeholders while they are empty', () => {
    const fields = setup({});
    expect(fields.chips.value).toEqual([
      { field: 'points', term: 'Points', text: 'No points', label: 'Points: none', empty: true },
      { field: 'due', term: 'Due date', text: 'No due date', label: 'Due: none', empty: true },
      { field: 'labels', term: 'Labels', text: 'No labels', label: 'Labels: none', empty: true },
    ]);
  });

  it('gives the set values in the same order', () => {
    const fields = setup({ points: 5, due: '2099-01-27', labels: ['ui', 'drawer'] });
    const [points, due, labels] = fields.chips.value;
    expect(points).toEqual({
      field: 'points',
      term: 'Points',
      text: '5 points',
      label: 'Points: 5 points',
      empty: false,
    });
    expect(due).toMatchObject({ field: 'due', term: 'Due date', text: 'Due Jan 27', empty: false, color: 'default' });
    expect(due.label.startsWith('Due: ')).toBe(true);
    expect(labels).toEqual({ field: 'labels', term: 'Labels', text: '', label: 'Labels: ui, drawer', empty: false });
  });

  it('gives zero points as a set value', () => {
    const fields = setup({ points: 0 });
    expect(fields.chips.value[0]).toEqual({
      field: 'points',
      term: 'Points',
      text: '0 points',
      label: 'Points: 0 points',
      empty: false,
    });
  });

  it('colors an unresolved due date in the past as an error', () => {
    const fields = setup({ due: '2000-01-03' });
    expect(fields.chips.value[1].color).toBe('error');
  });

  it('gives the empty labels chip when the ticket has no labels key', () => {
    const fields = setup({ labels: undefined });
    expect(fields.chips.value[2]).toEqual({
      field: 'labels',
      term: 'Labels',
      text: 'No labels',
      label: 'Labels: none',
      empty: true,
    });
  });

  it('has no Add menu', () => {
    const fields = setup({});
    expect(fields.menus.value).not.toHaveProperty('add');
    expect(fields.add).toBeUndefined();
  });
});

describe('saving the points', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    vi.restoreAllMocks();
  });

  it('clears the points when the field holds only spaces', () => {
    const writes = { move: vi.fn(), setFields: vi.fn(), preview: vi.fn() };
    const fields = setup({ points: 3 }, writes);
    fields.togglePop('points');
    fields.draft.value.points = '  ';
    fields.savePoints();
    expect(writes.setFields).toHaveBeenCalledWith('DEV-0010', { points: null }, 'DEV-0010 has no points');
    expect(fields.pop.value).toBeNull();
  });

  it('sends nothing for an empty field on a ticket with no points', () => {
    const writes = { move: vi.fn(), setFields: vi.fn(), preview: vi.fn() };
    const fields = setup({}, writes);
    fields.togglePop('points');
    fields.draft.value.points = '  ';
    fields.savePoints();
    expect(writes.setFields).not.toHaveBeenCalled();
    expect(fields.pop.value).not.toBeNull();
    expect(fields.draft.value.points).toBe('');
  });
});

describe('stopping the scope', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    scope = effectScope();
  });

  afterEach(() => vi.restoreAllMocks());

  it('removes the popover listeners and sends the pending step when the scope stops', () => {
    const addDoc = vi.spyOn(document, 'addEventListener');
    const addWin = vi.spyOn(window, 'addEventListener');
    const writes = { move: vi.fn(), setFields: vi.fn(), preview: vi.fn() };
    const fields = setup({ labels: ['Quality-of-Life'] }, writes);
    openNow(fields, 'labels');
    fields.step('priority', 'High');
    const added = (spy, type) => spy.mock.calls.find(([name]) => name === type)[1];
    const removeDoc = vi.spyOn(document, 'removeEventListener');
    const removeWin = vi.spyOn(window, 'removeEventListener');
    scope.stop();
    expect(removeDoc).toHaveBeenCalledWith('keydown', added(addDoc, 'keydown'), true);
    expect(removeDoc).toHaveBeenCalledWith('mousedown', added(addDoc, 'mousedown'));
    expect(removeWin).toHaveBeenCalledWith('resize', added(addWin, 'resize'));
    expect(removeWin).toHaveBeenCalledWith('scroll', added(addWin, 'scroll'), true);
    expect(removeWin).toHaveBeenCalledWith('pagehide', added(addWin, 'pagehide'));
    expect(writes.setFields).toHaveBeenCalledTimes(1);
  });
});

describe('chip terms', () => {
  beforeEach(() => {
    scope = effectScope();
  });

  afterEach(() => scope.stop());

  it('names the three popover fields for the card rows', () => {
    const fields = setup({});
    expect(fields.chips.value.map((c) => c.term)).toEqual(['Points', 'Due date', 'Labels']);
  });
});

describe('the popover position', () => {
  const observers = [];

  // The labels chip with a box at a fixed top and the height that the returned object holds.
  const stubChip = (box) => {
    document.querySelector('[data-field="labels"]').getBoundingClientRect = () => ({
      top: box.top,
      bottom: box.top + box.height,
      left: 10,
      height: box.height,
    });
  };

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    observers.length = 0;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback) {
          this.callback = callback;
          this.observed = [];
          this.disconnected = false;
          observers.push(this);
        }
        observe(el) {
          this.observed.push(el);
        }
        disconnect() {
          this.disconnected = true;
        }
      },
    );
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    vi.restoreAllMocks();
  });

  it('stays put when the labels chip grows or shrinks and its top is the same', async () => {
    const fields = setup({ labels: ['a'] });
    const box = { top: 100, height: 20 };
    stubChip(box);
    openNow(fields, 'labels');
    await nextTick();
    expect(fields.popPos.value.top).toBe(124);
    box.height = 60;
    fields.ticket.labels = ['a', 'b'];
    await nextTick();
    await nextTick();
    expect(fields.popPos.value.top).toBe(124);
  });

  it('follows the chip when its top moves', async () => {
    const fields = setup({ labels: ['a'] });
    const box = { top: 100, height: 20 };
    stubChip(box);
    openNow(fields, 'labels');
    await nextTick();
    box.top = 40;
    window.dispatchEvent(new Event('resize'));
    expect(fields.popPos.value.top).toBe(64);
  });

  it('observes the card while the popover is open and stops when it closes', async () => {
    const fields = setup({ labels: ['a'] });
    stubChip({ top: 100, height: 20 });
    expect(observers).toHaveLength(0);
    openNow(fields, 'labels');
    await nextTick();
    expect(observers).toHaveLength(1);
    expect(observers[0].observed).toEqual([document.getElementById('root')]);
    fields.closePop(false);
    expect(observers[0].disconnected).toBe(true);
  });

  it('places the popover again, with the chip height measured again, when the card changes width', async () => {
    const fields = setup({ labels: ['a'] });
    const box = { top: 100, height: 20 };
    stubChip(box);
    openNow(fields, 'labels');
    await nextTick();
    const [observer] = observers;
    observer.callback([{ contentRect: { width: 600 } }]);
    box.top = 50;
    box.height = 60;
    observer.callback([{ contentRect: { width: 232 } }]);
    expect(fields.popPos.value.top).toBe(114);
  });

  it('ignores a change of the card that leaves its width as it was', async () => {
    const fields = setup({ labels: ['a'] });
    const box = { top: 100, height: 20 };
    stubChip(box);
    openNow(fields, 'labels');
    await nextTick();
    const [observer] = observers;
    observer.callback([{ contentRect: { width: 232 } }]);
    box.height = 60;
    observer.callback([{ contentRect: { width: 232 } }]);
    expect(fields.popPos.value.top).toBe(124);
  });
});
