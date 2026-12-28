// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getTicket, moveTicket } from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardBatchMoves } from '@/composables/useBoardBatchMoves.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useToast } from '@/composables/useToast.js';

vi.mock('@/api/tickets.js', () => ({ editTicket: vi.fn(), getTicket: vi.fn(), moveTicket: vi.fn() }));

const live = vi.hoisted(() => ({ hold: vi.fn(), release: vi.fn() }));
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => live }));

const columns = [{ name: 'backlog' }, { name: 'todo' }, { name: 'in-progress' }, { name: 'done', resolved: true }];
const ticket = (code, column, rank, extra = {}) => ({
  code,
  title: code,
  column,
  type: 'task',
  priority: 'Medium',
  rank,
  hash: `${code}-h`,
  ...extra,
});

function seed() {
  useMeta().meta.value = { columns, can_write: true };
  const resolved = new Date().toISOString();
  useBoard().tickets.value = [
    ticket('DEV-0001', 'backlog', 1024),
    ticket('DEV-0002', 'todo', 1024),
    ticket('DEV-0003', 'todo', 2048),
    ticket('DEV-0004', 'in-progress', 1024),
    ticket('DEV-0005', 'done', 1024, { resolved }),
    ticket('DEV-0006', 'done', 2048, { resolved }),
  ];
}

const toasts = () => useToast().toasts.value.map((t) => [t.message, t.kind]);
const card = (code) => useBoard().tickets.value.find((t) => t.code === code);
const select = (...codes) => codes.forEach((c) => useBoardSelection().toggle(c));
const selected = () => useBoardSelection().selected.value;
const refuse = (status, message) => Object.assign(new Error(message), { status });
const deferred = () => {
  const answers = [];
  moveTicket.mockImplementation(
    (code, column) =>
      new Promise((resolve, reject) =>
        answers.push({
          ok: () => resolve({ ...card(code), column, hash: 'saved' }),
          fail: (e) => reject(e),
        }),
      ),
  );
  return answers;
};

beforeEach(() => {
  vi.resetAllMocks();
  seed();
  useBoardSelection().clear();
  useBoardView().collapsed.clear();
  useToast().toasts.value = [];
  moveTicket.mockImplementation(async (code, column) => ({ ...card(code), column, hash: 'saved' }));
  getTicket.mockImplementation(async (code) => ({ ...card(code) }));
});

afterEach(() => {
  useBoardSelection().clear();
  useBoardView().collapsed.clear();
  document.body.innerHTML = '';
});

describe('moving the selected cards to a lane', () => {
  it('writes each card in board order after the one before it, and says the result once', async () => {
    select('DEV-0004', 'DEV-0002');
    expect(selected()).toEqual(['DEV-0002', 'DEV-0004']);
    const answers = deferred();
    const done = useBoardBatchMoves().moveTo('done');
    await vi.waitFor(() => expect(moveTicket).toHaveBeenCalledTimes(1));
    expect(moveTicket).toHaveBeenLastCalledWith('DEV-0002', 'done', null, false);
    expect(live.hold).toHaveBeenCalledTimes(1);
    expect(live.release).not.toHaveBeenCalled();
    answers[0].ok();
    await vi.waitFor(() => expect(moveTicket).toHaveBeenCalledTimes(2));
    expect(moveTicket).toHaveBeenLastCalledWith('DEV-0004', 'done', null, false);
    answers[1].ok();
    await done;
    expect(live.release).toHaveBeenCalledTimes(1);
    expect(toasts()).toEqual([['Moved 2 tickets to Done', 'success']]);
    expect(useAnnounce().message.value).toBe('Moved 2 tickets to Done');
  });

  it('leaves out a card already in the lane without a request and without counting it', async () => {
    select('DEV-0005', 'DEV-0002');
    const answers = deferred();
    const batch = useBoardBatchMoves();
    const done = batch.moveTo('done');
    await vi.waitFor(() => expect(moveTicket).toHaveBeenCalledTimes(1));
    expect(batch.progress.value).toEqual({ done: 1, total: 1, verb: 'Moving' });
    expect(batch.isBusy.value).toBe(true);
    answers[0].ok();
    await done;
    expect(batch.isBusy.value).toBe(false);
    expect(moveTicket).toHaveBeenCalledTimes(1);
    expect(toasts()).toEqual([['Moved 1 ticket to Done', 'success']]);
  });

  it('writes nothing when every selected card is in the lane', async () => {
    select('DEV-0005');
    await useBoardBatchMoves().moveTo('done');
    expect(toasts()).toEqual([['DEV-0005 is already in Done', 'success']]);
    useToast().toasts.value = [];
    select('DEV-0006');
    await useBoardBatchMoves().moveTo('done');
    expect(toasts()).toEqual([['Those tickets are already in Done', 'success']]);
    expect(useAnnounce().message.value).toBe('Those tickets are already in Done');
    expect(moveTicket).not.toHaveBeenCalled();
  });

  it('moves the rest after a refusal and keeps the refused card selected', async () => {
    select('DEV-0001', 'DEV-0002', 'DEV-0003');
    moveTicket
      .mockImplementationOnce(async (code, column) => ({ ...card(code), column, hash: 'saved' }))
      .mockRejectedValueOnce(refuse(409, 'changed'))
      .mockImplementationOnce(async (code, column) => ({ ...card(code), column, hash: 'saved' }));
    await useBoardBatchMoves().moveTo('in-progress');
    expect(toasts()).toEqual([['Moved 2 of 3 tickets. DEV-0002 changed elsewhere.', 'warning']]);
    expect(card('DEV-0002').column).toBe('todo');
    expect([...selected()].sort()).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003']);
  });

  it('gives the server message of a refusal that is not a conflict', async () => {
    select('DEV-0001', 'DEV-0002', 'DEV-0003');
    moveTicket
      .mockImplementationOnce(async (code, column) => ({ ...card(code), column, hash: 'saved' }))
      .mockRejectedValueOnce(refuse(422, 'DEV-0002 follows its tickets'))
      .mockImplementationOnce(async (code, column) => ({ ...card(code), column, hash: 'saved' }));
    await useBoardBatchMoves().moveTo('in-progress');
    expect(toasts()).toEqual([['Moved 2 of 3 tickets. DEV-0002 follows its tickets.', 'warning']]);
  });

  it('toasts once when every move is refused, and keeps the cards in place and selected', async () => {
    select('DEV-0002', 'DEV-0003');
    moveTicket.mockRejectedValue(refuse(422, 'DEV-0002 follows its tickets'));
    await useBoardBatchMoves().moveTo('done');
    expect(toasts()).toEqual([['Could not move the tickets. DEV-0002 follows its tickets.', 'warning']]);
    expect(card('DEV-0002').column).toBe('todo');
    expect(card('DEV-0003').column).toBe('todo');
    expect(selected()).toEqual(['DEV-0002', 'DEV-0003']);
  });

  it('drops the moved cards of a lane that collapses while the batch runs', async () => {
    select('DEV-0002', 'DEV-0003');
    const answers = deferred();
    const done = useBoardBatchMoves().moveTo('done');
    await vi.waitFor(() => expect(moveTicket).toHaveBeenCalledTimes(1));
    answers[0].ok();
    await vi.waitFor(() => expect(moveTicket).toHaveBeenCalledTimes(2));
    useBoardView().collapsed.add('done');
    answers[1].ok();
    await done;
    expect(selected()).not.toContain('DEV-0002');
    expect(selected()).not.toContain('DEV-0003');
  });

  it('sends nothing for a viewer, a batch already running or an empty selection', async () => {
    await useBoardBatchMoves().moveTo('done');
    select('DEV-0002');
    useMeta().meta.value = { columns, can_write: false };
    await useBoardBatchMoves().moveTo('done');
    useMeta().meta.value = { columns, can_write: true };
    expect(moveTicket).not.toHaveBeenCalled();
    useBoardSelection().clear();
    select('DEV-0002');
    const answers = deferred();
    const batch = useBoardBatchMoves();
    const first = batch.moveTo('done');
    await vi.waitFor(() => expect(moveTicket).toHaveBeenCalledTimes(1));
    await batch.moveTo('in-progress');
    expect(moveTicket).toHaveBeenCalledTimes(1);
    answers[0].ok();
    await first;
  });
});

describe('placing the selected cards in a lane', () => {
  it('puts them together at the drop place in board order, past the cards a filter hides', async () => {
    useBoard().tickets.value = ['A', 'hidden', 'B', 'C', 'D'].map((code, i) =>
      ticket(code, 'todo', (i + 1) * 1024, { priority: code === 'hidden' ? 'Low' : 'Medium' }),
    );
    useBoardView().filters.priority = ['Medium'];
    select('A', 'D');
    await useBoardBatchMoves().moveToPlace('todo', { after: 'B', before: 'C' }, 'D');
    useBoardView().filters.priority = [];
    expect(useBoard().ordered.value.map((t) => t.code)).toEqual(['hidden', 'B', 'A', 'D', 'C']);
    expect(moveTicket.mock.calls.map(([code, , position]) => [code, position])).toEqual([
      ['A', 2],
      ['D', 3],
    ]);
    expect(toasts()).toEqual([['Moved 2 tickets to Todo', 'success']]);
  });
});

describe('focus after a batch', () => {
  const draw = () => {
    document.body.innerHTML = columns
      .map(
        (c) =>
          `<section data-kanban-column><ul data-column="${c.name}">${
            c.name === 'todo' ? '<li data-code="DEV-0002"><a data-card="DEV-0002" tabindex="0"></a></li>' : ''
          }</ul><button data-column-toggle></button></section>`,
      )
      .join('');
    /** @type {HTMLElement} */ (document.querySelector('[data-card="DEV-0002"]')).focus();
  };

  it('goes to the fold button of a lane that is collapsed', async () => {
    draw();
    useBoardView().collapsed.add('done');
    select('DEV-0002');
    await useBoardBatchMoves().moveTo('done');
    const toggle = document.querySelector('[data-column="done"]')?.closest('section')?.querySelector('button');
    expect(document.activeElement).toBe(toggle);
  });

  it('stays on the card when its lane is expanded', async () => {
    draw();
    select('DEV-0002');
    await useBoardBatchMoves().moveTo('done');
    expect(document.activeElement).toBe(document.querySelector('[data-card="DEV-0002"]'));
  });
});
