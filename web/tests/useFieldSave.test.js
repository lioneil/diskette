import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { editTicket, moveTicket } from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFieldSave } from '@/composables/useFieldSave.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

vi.mock('@/api/tickets.js', () => ({ editTicket: vi.fn(), moveTicket: vi.fn() }));

const card = (code, priority) => ({ code, column: 'todo', type: 'task', title: code, priority, hash: `${code}-h` });
/** @type {import('vue').EffectScope} */
let scope;

function setup(priority = 'low') {
  const { tickets } = useBoard();
  tickets.value = [card('ABC-0001', priority), card('ABC-0002', 'low')];
  const open = ref({ ...tickets.value[0] });
  const fields = scope.run(() => useFieldSave(() => open.value, useTicketWrites(open)));
  return { open, fields };
}

describe('stepping a field with the arrow keys', () => {
  beforeEach(() => {
    scope = effectScope();
    vi.useFakeTimers();
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('document', { addEventListener: () => {}, removeEventListener: () => {} });
    editTicket.mockReset();
    moveTicket.mockReset();
    moveTicket.mockImplementation(async (code, column) => ({ ...card(code, 'low'), column, hash: 'moved' }));
    editTicket.mockImplementation(async (code, fields) => ({ ...card(code, fields.priority), hash: 'saved' }));
  });
  afterEach(() => {
    scope.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('makes one write with the last value after a run of steps', async () => {
    const { open, fields } = setup();
    fields.step('priority', 'medium');
    fields.step('priority', 'high');
    fields.step('priority', 'critical');
    expect(open.value.priority).toBe('critical');
    expect(editTicket).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(700);
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(editTicket.mock.calls[0].slice(0, 2)).toEqual(['ABC-0001', { priority: 'critical' }]);
  });

  it('sends the steps to the ticket they were made on when another opens', async () => {
    const { open, fields } = setup();
    fields.step('priority', 'high');
    open.value = { ...card('ABC-0002', 'low') };
    await nextTick();
    await vi.advanceTimersByTimeAsync(0);
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(editTicket.mock.calls[0].slice(0, 2)).toEqual(['ABC-0001', { priority: 'high' }]);
  });

  it('keeps the stepped value shown when a live update arrives during the wait', async () => {
    const { open, fields } = setup();
    fields.step('priority', 'high');
    open.value = { ...open.value, priority: 'medium', hash: 'other' };
    await nextTick();
    expect(open.value.priority).toBe('high');
  });

  it('shows the earlier value again when the write fails', async () => {
    editTicket.mockRejectedValue(new Error('refused'));
    const { open, fields } = setup();
    fields.step('priority', 'high');
    await vi.advanceTimersByTimeAsync(700);
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(open.value.priority).toBe('low');
  });

  it('sends a waiting step with keepalive when the page goes away', async () => {
    const listeners = {};
    vi.stubGlobal('window', { addEventListener: (n, f) => (listeners[n] = f), removeEventListener: () => {} });
    const { fields } = setup();
    fields.step('priority', 'high');
    listeners.pagehide();
    await vi.advanceTimersByTimeAsync(0);
    expect(editTicket.mock.calls[0][3]).toBe(true);
  });

  it('saves a column picked from the menu as a move', async () => {
    const { fields } = setup();
    fields.pick('column', 'done');
    await vi.advanceTimersByTimeAsync(0);
    expect(moveTicket).toHaveBeenCalledTimes(1);
    expect(moveTicket.mock.calls[0].slice(0, 3)).toEqual(['ABC-0001', 'done', null]);
  });

  it('saves a stepped column once the keys are still', async () => {
    const { fields } = setup();
    fields.step('column', 'doing');
    fields.step('column', 'done');
    expect(moveTicket).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(600);
    expect(moveTicket).toHaveBeenCalledTimes(1);
    expect(moveTicket.mock.calls[0].slice(0, 3)).toEqual(['ABC-0001', 'done', null]);
  });
});
