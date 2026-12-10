// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { archiveTicket, deleteTicket, editTicket, getTicket } from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatchEdits } from '@/composables/usePlanningBatchEdits.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { useSprints } from '@/composables/useSprints.js';
import { useToast } from '@/composables/useToast.js';

vi.mock('@/api/tickets.js', () => ({
  editTicket: vi.fn(),
  getTicket: vi.fn(),
  moveTicket: vi.fn(),
  archiveTicket: vi.fn(),
  deleteTicket: vi.fn(),
}));

const confirm = vi.hoisted(() => ({ ask: vi.fn() }));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => confirm }));

const live = vi.hoisted(() => ({ hold: vi.fn(), release: vi.fn() }));
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => live }));

const columns = [{ name: 'backlog' }, { name: 'todo' }, { name: 'in-progress' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  hash: `${code}-h`,
  ...extra,
});

function seed() {
  useMeta().meta.value = { columns, can_write: true, team: [{ handle: 'lioneil' }] };
  useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active', name: 'Now' }];
  useBoard().tickets.value = [
    ticket('DEV-0006', { column: 'backlog', points: 4, rank: 1024 }),
    ticket('DEV-0007', { priority: 'High', points: 1, rank: 2048 }),
    ticket('DEV-0014', { priority: 'Low', assignee: 'lioneil', rank: 3072 }),
    ticket('DEV-0015', { rank: 4096 }),
  ];
}

const toasts = () => useToast().toasts.value.map((t) => [t.message, t.kind]);
const card = (code) => useBoard().tickets.value.find((t) => t.code === code);
const select = (...codes) => codes.forEach((c) => usePlanningSelection().toggle(c));
const selected = () => usePlanningSelection().selected.value;
const refuse = (status, message) => Object.assign(new Error(message), { status });

beforeEach(() => {
  vi.resetAllMocks();
  seed();
  usePlanningSelection().clear();
  useToast().toasts.value = [];
  confirm.ask.mockResolvedValue(true);
  editTicket.mockImplementation(async (code, fields) => ({ ...card(code), ...fields, hash: 'saved' }));
  getTicket.mockImplementation(async (code) => ({ ...card(code) }));
  archiveTicket.mockResolvedValue({});
  deleteTicket.mockResolvedValue({});
});

afterEach(() => {
  usePlanningSelection().clear();
  document.body.innerHTML = '';
});

describe('setting a field on the selection', () => {
  it('writes a priority to each ticket that has another one, in page order', async () => {
    select('DEV-0014', 'DEV-0007', 'DEV-0006');
    const edits = usePlanningBatchEdits();
    const answers = [];
    editTicket.mockImplementation(
      (code, fields) =>
        new Promise((resolve) => answers.push(() => resolve({ ...card(code), ...fields, hash: 'saved' }))),
    );
    const done = edits.setField('priority', 'High');
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(1));
    expect(edits.progress.value).toEqual({ done: 1, total: 2, verb: 'Updating' });
    answers[0]();
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(2));
    answers[1]();
    await done;
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0006', { priority: 'High' }, 'DEV-0006-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0014', { priority: 'High' }, 'DEV-0014-h');
    expect(toasts()).toEqual([['Set priority High on 2 tickets', 'success']]);
  });

  it('skips tickets that already have the value without a request', async () => {
    select('DEV-0006', 'DEV-0007');
    await usePlanningBatchEdits().setField('assignee', '');
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['Those tickets are already unassigned', 'success']]);
  });

  it('names the one ticket that already has the value', async () => {
    select('DEV-0007');
    await usePlanningBatchEdits().setField('priority', 'High');
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['DEV-0007 already has priority High', 'success']]);
  });

  it('keeps a ticket changed elsewhere selected and names it', async () => {
    select('DEV-0006', 'DEV-0007', 'DEV-0015');
    editTicket.mockImplementation(async (code, fields) => {
      if (code === 'DEV-0007') throw refuse(409, 'stale');
      return { ...card(code), ...fields, hash: 'saved' };
    });
    getTicket.mockImplementation(async (code) => ({ ...card(code), title: 'Changed elsewhere' }));
    await usePlanningBatchEdits().setField('priority', 'Low');
    expect(editTicket).toHaveBeenCalledWith('DEV-0015', { priority: 'Low' }, 'DEV-0015-h');
    expect(toasts()).toEqual([['Set priority Low on 2 of 3 tickets. DEV-0007 changed elsewhere.', 'warning']]);
    expect(selected()).toEqual(['DEV-0006', 'DEV-0007', 'DEV-0015']);
  });
});

describe('removing the selection', () => {
  it('archives each ticket in page order with one toast, and keeps a refused ticket selected', async () => {
    select('DEV-0014', 'DEV-0006', 'DEV-0007');
    archiveTicket.mockImplementation(async (code) => {
      if (code === 'DEV-0014') throw refuse(404, 'no ticket DEV-0014');
      return {};
    });
    await usePlanningBatchEdits().archive();
    expect(archiveTicket.mock.calls.map(([code]) => code)).toEqual(['DEV-0006', 'DEV-0007', 'DEV-0014']);
    expect(toasts()).toEqual([['Archived 2 of 3 tickets. No ticket DEV-0014.', 'warning']]);
    expect(selected()).toEqual(['DEV-0014']);
    expect(card('DEV-0006')).toBeUndefined();
    expect(card('DEV-0007')).toBeUndefined();
  });

  it('sends nothing when the user cancels a delete', async () => {
    select('DEV-0006', 'DEV-0007', 'DEV-0014');
    confirm.ask.mockResolvedValue(false);
    await usePlanningBatchEdits().remove();
    expect(deleteTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([]);
    expect(selected()).toEqual(['DEV-0006', 'DEV-0007', 'DEV-0014']);
    const [options] = confirm.ask.mock.calls[0];
    expect(options.title).toBe('Delete 3 tickets permanently?');
    expect(options.typed).toBe('3');
    expect(options.items).toEqual([
      { code: 'DEV-0006', title: 'DEV-0006', points: 4 },
      { code: 'DEV-0007', title: 'DEV-0007', points: 1 },
      { code: 'DEV-0014', title: 'DEV-0014', points: undefined },
    ]);
  });

  it('deletes with one toast and no toast per ticket', async () => {
    select('DEV-0014', 'DEV-0006', 'DEV-0007');
    await usePlanningBatchEdits().remove();
    expect(deleteTicket.mock.calls.map(([code]) => code)).toEqual(['DEV-0006', 'DEV-0007', 'DEV-0014']);
    expect(toasts()).toEqual([['Deleted 3 tickets', 'success']]);
  });
});
