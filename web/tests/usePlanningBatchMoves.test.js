// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { editTicket, getTicket } from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useSprints } from '@/composables/useSprints.js';
import { useToast } from '@/composables/useToast.js';

vi.mock('@/api/tickets.js', () => ({ editTicket: vi.fn(), getTicket: vi.fn(), moveTicket: vi.fn() }));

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
  useMeta().meta.value = { columns, can_write: true };
  useSprints().sprints.value = [
    { code: 'SPRINT-0001', state: 'closed', name: 'Old' },
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
  ];
  useBoard().tickets.value = [
    ticket('DEV-0001', { sprint: 'SPRINT-0002', points: 5, rank: 1024 }),
    ticket('DEV-0002', { sprint: 'SPRINT-0002', points: 3, rank: 2048, column: 'in-progress' }),
    ticket('DEV-0003', { sprint: 'SPRINT-0002', points: 2, rank: 3072, column: 'done' }),
    ticket('DEV-0013', { sprint: 'SPRINT-0002', points: 1, rank: 4096, column: 'done' }),
    ticket('DEV-0004', { sprint: 'SPRINT-0003', rank: 1024 }),
    ticket('DEV-0005', { sprint: 'SPRINT-0003', points: 2, rank: 2048 }),
    ticket('DEV-0006', { column: 'backlog', points: 4, rank: 1024 }),
    ticket('DEV-0007', { points: 1, rank: 2048 }),
    ticket('DEV-0014', { rank: 3072 }),
    ticket('DEV-0015', { rank: 4096 }),
  ];
}

const toasts = () => useToast().toasts.value.map((t) => [t.message, t.kind]);
const group = (code) =>
  usePlanningGroups()
    .groupsInOrder()
    .find((g) => g.code === code);
const card = (code) => useBoard().tickets.value.find((t) => t.code === code);
const select = (...codes) => codes.forEach((c) => usePlanningSelection().toggle(c));
const selected = () => usePlanningSelection().selected.value;
const refuse = (status, message) => Object.assign(new Error(message), { status });

beforeEach(() => {
  vi.resetAllMocks();
  Object.assign(usePlanningView().sort, usePlanningView().DEFAULT_SORT, { doneLast: false });
  seed();
  usePlanningSelection().clear();
  useToast().toasts.value = [];
  editTicket.mockImplementation(async (code, fields) => ({ ...card(code), ...fields, hash: 'saved' }));
  getTicket.mockImplementation(async (code) => ({ ...card(code) }));
});

afterEach(() => {
  usePlanningSelection().clear();
  document.body.innerHTML = '';
});

describe('moving the selection to a group', () => {
  it('writes each ticket in page order after the one before it, and says the result once', async () => {
    select('DEV-0007', 'DEV-0006');
    expect(selected()).toEqual(['DEV-0006', 'DEV-0007']);
    const answers = [];
    editTicket.mockImplementation(
      (code, fields) =>
        new Promise((resolve) => answers.push(() => resolve({ ...card(code), ...fields, hash: 'saved' }))),
    );
    const done = usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(1));
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0006', { sprint: 'SPRINT-0003', position: 2 }, 'DEV-0006-h');
    expect(live.hold).toHaveBeenCalledTimes(1);
    expect(live.release).not.toHaveBeenCalled();
    answers[0]();
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(2));
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0007', { sprint: 'SPRINT-0003', position: 3 }, 'DEV-0007-h');
    answers[1]();
    await done;
    expect(live.release).toHaveBeenCalledTimes(1);
    expect(toasts()).toEqual([['Moved 2 tickets to SPRINT-0003, now 7 points', 'success']]);
    expect(useAnnounce().message.value).toBe('Moved 2 tickets to SPRINT-0003, now 7 points');
  });

  it('skips a ticket already in the target without a request and without counting it', async () => {
    select('DEV-0004', 'DEV-0006');
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(toasts()).toEqual([['Moved 1 ticket to SPRINT-0003, now 6 points', 'success']]);
  });

  it('writes nothing when every selected ticket is in the target', async () => {
    select('DEV-0004');
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    select('DEV-0005');
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([
      ['DEV-0004 is already in SPRINT-0003', 'success'],
      ['Those tickets are already in SPRINT-0003', 'success'],
    ]);
  });

  it('sends an open ticket to the backlog with a position and a done ticket without one, and offers Undo', async () => {
    select('DEV-0002', 'DEV-0003');
    await usePlanningBatchMoves().moveTo(usePlanningGroups().backlog);
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0002', { sprint: '', position: 4 }, 'DEV-0002-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0003', { sprint: '' }, 'DEV-0003-h');
    const [toast] = useToast().toasts.value;
    expect(toast.message).toBe('Moved 2 tickets to the backlog. 1 done ticket is not listed there.');
    expect(toast.action.label).toBe('Undo');
    expect(selected()).toEqual(['DEV-0002']);
    editTicket.mockClear();
    await toast.action.run();
    expect(editTicket).toHaveBeenCalledWith('DEV-0003', { sprint: 'SPRINT-0002' }, 'saved');
    expect(toasts().at(-1)).toEqual(['Move undone', 'success']);
    expect(live.hold).toHaveBeenCalledTimes(2);
    expect(live.release).toHaveBeenCalledTimes(2);
  });

  it('does nothing when Undo is chosen while another batch runs', async () => {
    select('DEV-0003');
    await usePlanningBatchMoves().moveTo(usePlanningGroups().backlog);
    const [toast] = useToast().toasts.value;
    select('DEV-0001');
    const answers = [];
    editTicket.mockClear();
    editTicket.mockImplementation(
      (code, fields) =>
        new Promise((resolve) => answers.push(() => resolve({ ...card(code), ...fields, hash: 'saved' }))),
    );
    const done = usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(1));
    const undone = toast.action.run();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const started = editTicket.mock.calls.length;
    answers.forEach((answer) => answer());
    await Promise.all([done, undone]);
    expect(started).toBe(1);
    expect(live.hold).toHaveBeenCalledTimes(2);
    expect(live.release).toHaveBeenCalledTimes(2);
  });

  it('sends nothing to a closed group, from a viewer, with no selection or while a batch runs', async () => {
    select('DEV-0006');
    await usePlanningBatchMoves().moveTo(group('SPRINT-0001') ?? { code: 'SPRINT-0001', state: 'closed' });
    useMeta().meta.value = { columns, can_write: false };
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    useMeta().meta.value = { columns, can_write: true };
    usePlanningSelection().clear();
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(editTicket).not.toHaveBeenCalled();
  });
});

describe('a row that stops being shown during a batch', () => {
  it('is not moved', async () => {
    select('DEV-0001', 'DEV-0007');
    const answers = [];
    editTicket.mockImplementation(
      (code, fields) =>
        new Promise((resolve) => answers.push(() => resolve({ ...card(code), ...fields, hash: 'saved' }))),
    );
    const done = usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(1));
    usePlanningCollapse().toggle(usePlanningGroups().backlog);
    answers[0]();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const started = editTicket.mock.calls.length;
    answers.forEach((answer) => answer());
    await done;
    usePlanningCollapse().toggle(usePlanningGroups().backlog);
    expect(started).toBe(1);
    expect(card('DEV-0007').sprint).toBeUndefined();
    expect(toasts()).toEqual([['Moved 1 ticket to SPRINT-0003, now 7 points', 'success']]);
  });
});

describe('a refused write', () => {
  it('moves the other tickets, keeps the refused one selected and shows the server version of it', async () => {
    select('DEV-0001', 'DEV-0002', 'DEV-0007');
    editTicket.mockImplementation(async (code, fields) => {
      if (code === 'DEV-0002') throw refuse(409, 'stale');
      return { ...card(code), ...fields, hash: 'saved' };
    });
    getTicket.mockImplementation(async (code) => ({ ...card(code), title: 'Changed elsewhere' }));
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(editTicket).toHaveBeenCalledTimes(3);
    expect(card('DEV-0001').sprint).toBe('SPRINT-0003');
    expect(card('DEV-0007').sprint).toBe('SPRINT-0003');
    expect(card('DEV-0002').sprint).toBe('SPRINT-0002');
    expect(card('DEV-0002').title).toBe('Changed elsewhere');
    expect(getTicket).toHaveBeenCalledWith('DEV-0002');
    expect(selected()).toHaveLength(3);
    expect(selected()).toContain('DEV-0002');
    expect(toasts()).toEqual([['Moved 2 of 3 tickets. DEV-0002 changed elsewhere.', 'warning']]);
  });

  it('gives the reason of a refusal that is not a conflict', async () => {
    select('DEV-0001', 'DEV-0002', 'DEV-0007');
    editTicket.mockImplementation(async (code, fields) => {
      if (code === 'DEV-0002') throw refuse(400, 'Sprint SPRINT-0003 is full');
      return { ...card(code), ...fields, hash: 'saved' };
    });
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(toasts()).toEqual([['Moved 2 of 3 tickets. Sprint SPRINT-0003 is full.', 'warning']]);
  });

  it('says the tickets could not move when every write is refused, and keeps every row selected', async () => {
    select('DEV-0001', 'DEV-0002', 'DEV-0007');
    editTicket.mockRejectedValue(refuse(400, 'The server is down'));
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(toasts()).toEqual([['Could not move the tickets. The server is down.', 'warning']]);
    expect(selected()).toHaveLength(3);
    expect(card('DEV-0001').sprint).toBe('SPRINT-0002');
  });
});

describe('progress', () => {
  it('counts the tickets started, is busy meanwhile, ignores a second batch and is null afterward', async () => {
    select('DEV-0001', 'DEV-0002', 'DEV-0007');
    const answers = [];
    editTicket.mockImplementation(
      (code, fields) =>
        new Promise((resolve) => answers.push(() => resolve({ ...card(code), ...fields, hash: 'saved' }))),
    );
    const batch = usePlanningBatchMoves();
    expect(batch.isBusy.value).toBe(false);
    const done = batch.moveTo(group('SPRINT-0003'));
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(1));
    expect(batch.progress.value).toEqual({ done: 1, total: 3, verb: 'Moving' });
    expect(batch.isBusy.value).toBe(true);
    await batch.moveTo(group('SPRINT-0003'));
    expect(editTicket).toHaveBeenCalledTimes(1);
    answers[0]();
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(2));
    expect(batch.progress.value).toEqual({ done: 2, total: 3, verb: 'Moving' });
    answers[1]();
    await vi.waitFor(() => expect(editTicket).toHaveBeenCalledTimes(3));
    answers[2]();
    await done;
    expect(batch.progress.value).toBeNull();
    expect(batch.isBusy.value).toBe(false);
  });

  it('counts only the tickets a move writes, leaving out those already in the target', async () => {
    select('DEV-0004', 'DEV-0005', 'DEV-0006', 'DEV-0007', 'DEV-0014');
    const seen = [];
    editTicket.mockImplementation(async (code, fields) => {
      seen.push({ ...usePlanningBatchMoves().progress.value });
      return { ...card(code), ...fields, hash: 'saved' };
    });
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(seen).toEqual([
      { done: 1, total: 3, verb: 'Moving' },
      { done: 2, total: 3, verb: 'Moving' },
      { done: 3, total: 3, verb: 'Moving' },
    ]);
  });
});

describe('moving the selection to the top or bottom of its groups', () => {
  it('puts two tickets of one part together at its first places, in page order', async () => {
    select('DEV-0014', 'DEV-0015');
    await usePlanningBatchMoves().toEdge('top');
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0014', { position: 0 }, 'DEV-0014-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0015', { position: 1 }, 'DEV-0015-h');
    expect(toasts()).toEqual([['Moved 2 tickets to the top of their group', 'success']]);
  });

  it('says one ticket went to the top of its group', async () => {
    select('DEV-0014');
    await usePlanningBatchMoves().toEdge('top');
    expect(toasts()).toEqual([['Moved 1 ticket to the top of its group', 'success']]);
  });

  it('puts two tickets after the rest at the bottom, keeping their order', async () => {
    select('DEV-0006', 'DEV-0007');
    await usePlanningBatchMoves().toEdge('bottom');
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0006', { position: 3 }, 'DEV-0006-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0007', { position: 3 }, 'DEV-0007-h');
    expect(toasts().at(-1)).toEqual(['Moved 2 tickets to the bottom of their group', 'success']);
  });

  it('leaves tickets already at the bottom of their group in place and says so', async () => {
    select('DEV-0002', 'DEV-0003', 'DEV-0013');
    await usePlanningBatchMoves().toEdge('bottom');
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['Those tickets are already at the bottom of their group', 'success']]);
  });

  it('moves the first of two tickets above an unselected ticket to the end, then the second', async () => {
    card('DEV-0015').sprint = 'SPRINT-0003';
    select('DEV-0006', 'DEV-0014');
    await usePlanningBatchMoves().toEdge('bottom');
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0006', { position: 2 }, 'DEV-0006-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0014', { position: 2 }, 'DEV-0014-h');
  });

  it('moves two tickets above an unselected ticket to the end, in page order', async () => {
    card('DEV-0015').sprint = 'SPRINT-0003';
    select('DEV-0006', 'DEV-0007');
    await usePlanningBatchMoves().toEdge('bottom');
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0006', { position: 2 }, 'DEV-0006-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0007', { position: 2 }, 'DEV-0007-h');
  });

  it('puts a done and an open ticket at the top of their own parts while Done last is on', async () => {
    usePlanningView().sort.doneLast = true;
    select('DEV-0002', 'DEV-0013');
    await usePlanningBatchMoves().toEdge('top');
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0002', { position: 0 }, 'DEV-0002-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0013', { position: 2 }, 'DEV-0013-h');
  });

  it('says tickets of several groups went to the top of their groups', async () => {
    select('DEV-0002', 'DEV-0005', 'DEV-0007');
    await usePlanningBatchMoves().toEdge('top');
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0002', { position: 0 }, 'DEV-0002-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0005', { position: 0 }, 'DEV-0005-h');
    expect(editTicket).toHaveBeenNthCalledWith(3, 'DEV-0007', { position: 0 }, 'DEV-0007-h');
    expect(toasts()).toEqual([['Moved 3 tickets to the top of their groups', 'success']]);
  });

  it('sends nothing for a ticket already in its place and counts it in the toast', async () => {
    select('DEV-0004', 'DEV-0014');
    await usePlanningBatchMoves().toEdge('top');
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(toasts()).toEqual([['Moved 2 tickets to the top of their groups', 'success']]);
  });

  it('says so when the only selected ticket is already at the edge', async () => {
    select('DEV-0004');
    await usePlanningBatchMoves().toEdge('top');
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['DEV-0004 is already at the top of its group', 'success']]);
  });

  it('writes nothing while the rows are not in planning order', async () => {
    usePlanningView().sort.field = 'priority';
    select('DEV-0014');
    await usePlanningBatchMoves().toEdge('top');
    expect(editTicket).not.toHaveBeenCalled();
    expect(live.hold).not.toHaveBeenCalled();
  });

  describe('a hash this batch made stale', () => {
    const stale = () => {
      editTicket.mockImplementation(async (code, fields, hash) => {
        if (code === 'DEV-0015' && hash === 'DEV-0015-h') throw refuse(409, 'stale');
        return { ...card(code), ...fields, hash: 'saved' };
      });
    };

    it('retries once with the fresh hash when only the hash, rank and updated time differ', async () => {
      select('DEV-0014', 'DEV-0015');
      stale();
      getTicket.mockImplementation(async (code) => ({ ...card(code), hash: 'fresh', rank: 9999, updated: 'later' }));
      await usePlanningBatchMoves().toEdge('top');
      expect(editTicket).toHaveBeenCalledTimes(3);
      expect(editTicket).toHaveBeenLastCalledWith('DEV-0015', { position: 1 }, 'fresh');
      expect(toasts()).toEqual([['Moved 2 tickets to the top of their group', 'success']]);
    });

    it('retries when the server answers the full ticket, which holds more than the card does', async () => {
      select('DEV-0014', 'DEV-0015');
      stale();
      getTicket.mockImplementation(async (code) => ({
        ...card(code),
        hash: 'fresh',
        rank: 9999,
        updated: 'later',
        body: 'Some text',
        links: [],
        docs: [],
        comments: [],
      }));
      await usePlanningBatchMoves().toEdge('top');
      expect(editTicket).toHaveBeenCalledTimes(3);
      expect(editTicket).toHaveBeenLastCalledWith('DEV-0015', { position: 1 }, 'fresh');
      expect(toasts()).toEqual([['Moved 2 tickets to the top of their group', 'success']]);
    });

    it('is a conflict when anything else differs', async () => {
      select('DEV-0014', 'DEV-0015');
      stale();
      getTicket.mockImplementation(async (code) => ({ ...card(code), hash: 'fresh', sprint: 'SPRINT-0003' }));
      await usePlanningBatchMoves().toEdge('top');
      expect(editTicket).toHaveBeenCalledTimes(2);
      expect(toasts()).toEqual([['Moved 1 of 2 tickets. DEV-0015 changed elsewhere.', 'warning']]);
      expect(selected()).toContain('DEV-0015');
    });
  });
});

describe('dropping the selection at a place', () => {
  it('places tickets from two groups together in page order', async () => {
    select('DEV-0001', 'DEV-0006', 'DEV-0007');
    await usePlanningBatchMoves().moveToPlace(group('SPRINT-0003'), 1, 'DEV-0007');
    expect(editTicket).toHaveBeenCalledTimes(3);
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0001', { sprint: 'SPRINT-0003', position: 1 }, 'DEV-0001-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0006', { sprint: 'SPRINT-0003', position: 2 }, 'DEV-0006-h');
    expect(editTicket).toHaveBeenNthCalledWith(3, 'DEV-0007', { sprint: 'SPRINT-0003', position: 3 }, 'DEV-0007-h');
    expect(toasts()).toEqual([['Moved 3 tickets to SPRINT-0003, now 12 points', 'success']]);
    expect(useAnnounce().message.value).toBe('3 tickets moved to position 2 of 5 in SPRINT-0003');
  });

  it('reorders tickets within their group', async () => {
    select('DEV-0006', 'DEV-0014');
    await usePlanningBatchMoves().moveToPlace(usePlanningGroups().backlog, 2, 'DEV-0006');
    expect(editTicket).toHaveBeenCalledTimes(2);
    for (const [, fields] of editTicket.mock.calls) expect(Object.keys(fields)).toEqual(['position']);
    expect(toasts()).toEqual([['Moved 2 tickets to position 3 in the backlog', 'success']]);
    const { rowsFor, backlog } = usePlanningGroups();
    expect(rowsFor(backlog).map((t) => t.code)).toEqual(['DEV-0007', 'DEV-0015', 'DEV-0006', 'DEV-0014']);
  });

  it('sends nothing when the drop leaves every ticket in place', async () => {
    select('DEV-0006', 'DEV-0007');
    await usePlanningBatchMoves().moveToPlace(usePlanningGroups().backlog, 0, 'DEV-0006');
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([]);
  });

  it('places the next ticket after the last one placed when a write between them is refused', async () => {
    select('DEV-0001', 'DEV-0006', 'DEV-0007');
    editTicket.mockImplementation(async (code, fields) => {
      if (code === 'DEV-0006') throw refuse(409, 'stale');
      return { ...card(code), ...fields, hash: 'saved' };
    });
    getTicket.mockImplementation(async (code) => ({ ...card(code), title: 'Changed elsewhere' }));
    await usePlanningBatchMoves().moveToPlace(group('SPRINT-0003'), 1, 'DEV-0007');
    expect(editTicket).toHaveBeenCalledTimes(3);
    expect(editTicket).toHaveBeenNthCalledWith(3, 'DEV-0007', { sprint: 'SPRINT-0003', position: 2 }, 'DEV-0007-h');
    expect(toasts()).toEqual([['Moved 2 of 3 tickets. DEV-0006 changed elsewhere.', 'warning']]);
    expect(selected()).toHaveLength(3);
  });
});

describe('focus', () => {
  const row = (code) => {
    const el = document.createElement('button');
    el.dataset.row = code;
    document.body.append(el);
    return el;
  };

  it('stays on the row that had it', async () => {
    const el = row('DEV-0014');
    el.focus();
    select('DEV-0014');
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(document.activeElement).toBe(el);
  });

  it('goes to the group chevron when the bar button that had focus leaves with an empty selection', async () => {
    const tray = document.createElement('div');
    tray.setAttribute('role', 'toolbar');
    const button = document.createElement('button');
    tray.append(button);
    const groupEl = document.createElement('div');
    groupEl.dataset.group = 'backlog';
    const chevron = document.createElement('button');
    chevron.dataset.chevron = '';
    groupEl.append(chevron);
    document.body.append(tray, groupEl);
    button.focus();
    select('DEV-0003');
    await usePlanningBatchMoves().moveTo(usePlanningGroups().backlog);
    expect(selected()).toEqual([]);
    expect(document.activeElement).toBe(chevron);
  });

  it('stays on the bar button while the selection is not empty', async () => {
    const tray = document.createElement('div');
    tray.setAttribute('role', 'toolbar');
    const button = document.createElement('button');
    tray.append(button);
    document.body.append(tray);
    button.focus();
    select('DEV-0007');
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(document.activeElement).toBe(button);
  });

  it('goes to the row the page drew again in its place', async () => {
    const el = row('DEV-0014');
    el.focus();
    select('DEV-0014');
    let drawn;
    editTicket.mockImplementation(async (code, fields) => {
      el.remove();
      drawn = row('DEV-0014');
      return { ...card(code), ...fields, hash: 'saved' };
    });
    await usePlanningBatchMoves().moveTo(group('SPRINT-0003'));
    expect(document.activeElement).toBe(drawn);
  });
});
