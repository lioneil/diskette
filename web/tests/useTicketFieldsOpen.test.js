// @vitest-environment happy-dom
import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTicketFields } from '@/composables/useTicketFields.js';

const ticket = (labels) => ({ code: 'DEV-0010', column: 'done', type: 'feature', priority: 'Medium', labels });

let scope;

// The drawer's chips as the fields composable finds them, by their data-field attribute.
function setup(labels, writes = { move() {}, setFields() {}, preview() {} }) {
  document.body.innerHTML = `<div id="root"><button data-field="priority">Medium</button>${
    labels.length ? '<button data-field="labels">Labels</button>' : ''
  }<button data-field="add">Add</button></div>`;
  const els = { root: ref(document.getElementById('root')), pop: ref(null) };
  return scope.run(() => useTicketFields(() => ticket(labels), writes, els));
}

describe('opening a field from a drawer key', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    vi.restoreAllMocks();
  });

  it('clicks the chip of a menu field', () => {
    const fields = setup([]);
    const click = vi.spyOn(document.querySelector('[data-field="priority"]'), 'click');
    fields.openField('priority');
    expect(click).toHaveBeenCalled();
  });

  it('opens the labels popover from the labels chip', () => {
    const fields = setup(['Quality-of-Life']);
    fields.openField('labels');
    expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-field="labels"]') });
  });

  it('opens the labels popover from Add while the ticket has no labels', () => {
    const fields = setup([]);
    fields.openField('labels');
    expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-field="add"]') });
  });
});

describe('the Add menu', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    vi.restoreAllMocks();
  });

  it('offers points, the due date and the labels in Add', () => {
    const fields = setup([]);
    expect(fields.menus.value.add.map((i) => i.key)).toEqual(['points', 'due', 'labels']);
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
    const fields = setup(['Quality-of-Life'], writes);
    fields.openField('labels');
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
