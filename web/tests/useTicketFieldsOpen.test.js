// @vitest-environment happy-dom
import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/useSprints.js', () => ({
  useSprints: () => ({ sprints: { value: [] }, loadSprints: () => {} }),
}));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: () => {} }) }));

import { useTicketFields } from '@/composables/useTicketFields.js';

const ticket = (labels) => ({ code: 'DEV-0010', column: 'done', type: 'feature', priority: 'Medium', labels });

let scope;

// The drawer's chips as the fields composable finds them, by their data-f attribute.
function setup(labels) {
  document.body.innerHTML = `<div id="root"><button data-f="column">Done</button>${
    labels.length ? '<button data-f="labels">Labels</button>' : ''
  }<button data-f="add">Add</button></div>`;
  const els = { root: ref(document.getElementById('root')), late: ref(null), pop: ref(null) };
  return scope.run(() => useTicketFields(() => ticket(labels), { move() {}, setFields() {}, preview() {} }, els));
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
    const click = vi.spyOn(document.querySelector('[data-f="column"]'), 'click');
    fields.openField('column');
    expect(click).toHaveBeenCalled();
  });

  it('opens the labels popover from the labels chip', () => {
    const fields = setup(['Quality-of-Life']);
    fields.openField('labels');
    expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-f="labels"]') });
  });

  it('opens the labels popover from Add while the ticket has no labels', () => {
    const fields = setup([]);
    fields.openField('labels');
    expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-f="add"]') });
  });
});
