// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { editTicket, getTicket, moveTicket } from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { useBoard } from '@/composables/useBoard.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprints } from '@/composables/useSprints.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useToast } from '@/composables/useToast.js';

vi.mock('@/api/tickets.js', () => ({ editTicket: vi.fn(), getTicket: vi.fn(), moveTicket: vi.fn() }));

const played = vi.fn();
const captured = vi.fn(() => played);
vi.mock('@/composables/usePlanningMotion.js', () => ({ usePlanningMotion: () => ({ capture: captured }) }));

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

function seed(canWrite = true) {
  useMeta().meta.value = { columns, can_write: canWrite };
  useSprints().sprints.value = [
    { code: 'SPRINT-0001', state: 'closed', name: 'Old' },
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
  ];
  useBoard().tickets.value = [
    ticket('DEV-0001', { sprint: 'SPRINT-0002', points: 5 }),
    ticket('DEV-0004', { sprint: 'SPRINT-0003' }),
    ticket('DEV-0005', { sprint: 'SPRINT-0003', points: 2 }),
    ticket('DEV-0007', { points: 1 }),
    ticket('DEV-0002', { sprint: 'SPRINT-0002', points: 3, column: 'in-progress' }),
    ticket('DEV-0006', { column: 'backlog', points: 4 }),
    ticket('DEV-0003', { sprint: 'SPRINT-0002', points: 2, column: 'done' }),
    ticket('DEV-0008', { column: 'done', points: 8 }),
    ticket('DEV-0009', { sprint: 'SPRINT-0001', column: 'done' }),
  ];
}

const toasts = () => useToast().toasts.value.map((t) => [t.message, t.kind]);
const group = (code) =>
  usePlanningGroups()
    .groupsInOrder()
    .find((g) => g.code === code);
const sprintOf = (code) => useBoard().tickets.value.find((t) => t.code === code).sprint;

beforeEach(async () => {
  vi.resetAllMocks();
  Object.assign(usePlanningView().sort, usePlanningView().DEFAULT_SORT, { doneLast: false });
  captured.mockImplementation(() => played);
  seed();
  useToast().toasts.value = [];
  editTicket.mockImplementation(async (code, fields) => ({
    ...useBoard().tickets.value.find((t) => t.code === code),
    ...fields,
    hash: 'saved',
  }));
  moveTicket.mockImplementation(async (code, column) => ({
    ...useBoard().tickets.value.find((t) => t.code === code),
    column,
    hash: 'moved',
  }));
});

describe('moving a ticket to a group', () => {
  it('sends the sprint code and the ticket hash, moves the card at once and says where it went', async () => {
    const { moveToGroup } = usePlanningRowMoves();
    const done = moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(sprintOf('DEV-0007')).toBe('SPRINT-0003');
    await done;
    expect(editTicket).toHaveBeenCalledWith('DEV-0007', { sprint: 'SPRINT-0003' }, 'DEV-0007-h');
    expect(moveTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['Moved DEV-0007 to SPRINT-0003', 'success']]);
    expect(useAnnounce().message.value).toBe('DEV-0007 moved to SPRINT-0003, which now has 3 tickets and 3 points');
  });

  it('sends an empty sprint for the backlog', async () => {
    await usePlanningRowMoves().moveToGroup('DEV-0004', usePlanningGroups().backlog);
    expect(editTicket).toHaveBeenCalledWith('DEV-0004', { sprint: '' }, 'DEV-0004-h');
    expect(toasts()).toEqual([['Moved DEV-0004 to the backlog', 'success']]);
    expect(useAnnounce().message.value).toBe('DEV-0004 moved to the backlog, which now has 3 tickets and 5 points');
  });

  it('adds to the active sprint and says its new total', async () => {
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0002'));
    expect(toasts()).toEqual([['Added DEV-0007 to the active sprint SPRINT-0002, now 11 points', 'success']]);
  });

  it('removes from the active sprint and says its new total', async () => {
    await usePlanningRowMoves().moveToGroup('DEV-0001', group('SPRINT-0003'));
    expect(toasts()).toEqual([['Removed DEV-0001 from the active sprint SPRINT-0002, now 5 points', 'success']]);
  });

  it('sends an empty sprint for a done ticket sent to the backlog, with the done wording and an Undo action', async () => {
    await usePlanningRowMoves().moveToGroup('DEV-0003', usePlanningGroups().backlog);
    expect(editTicket).toHaveBeenCalledWith('DEV-0003', { sprint: '' }, 'DEV-0003-h');
    const [toast] = useToast().toasts.value;
    expect(toast.message).toBe('Moved DEV-0003 to the backlog. Done tickets are not listed there.');
    expect(toast.action.label).toBe('Undo');
    expect(useAnnounce().message.value).toBe(
      'DEV-0003 moved to the backlog. Done tickets are not listed there. Undo is in the notification.',
    );
  });

  it('takes a done ticket out of the rows of its group and lowers the tally', async () => {
    const { rowsFor, tally } = usePlanningGroups();
    expect(tally(rowsFor(group('SPRINT-0002')))).toBe('3 tickets, 10 points');
    await usePlanningRowMoves().moveToGroup('DEV-0003', usePlanningGroups().backlog);
    expect(rowsFor(group('SPRINT-0002')).map((t) => t.code)).toEqual(['DEV-0001', 'DEV-0002']);
    expect(rowsFor(usePlanningGroups().backlog).map((t) => t.code)).not.toContain('DEV-0003');
    expect(tally(rowsFor(group('SPRINT-0002')))).toBe('2 tickets, 8 points');
  });

  describe('Undo of a done ticket sent to the backlog', () => {
    async function sent() {
      await usePlanningRowMoves().moveToGroup('DEV-0003', usePlanningGroups().backlog);
      editTicket.mockClear();
      useAnnounce().message.value = '';
      return useToast().toasts.value[0];
    }

    it('sends the source sprint with the hash the move gave the ticket, and the row returns', async () => {
      const toast = await sent();
      await toast.action.run();
      expect(editTicket).toHaveBeenCalledWith('DEV-0003', { sprint: 'SPRINT-0002' }, 'saved');
      expect(sprintOf('DEV-0003')).toBe('SPRINT-0002');
      expect(
        usePlanningGroups()
          .rowsFor(group('SPRINT-0002'))
          .map((t) => t.code),
      ).toContain('DEV-0003');
      expect(useAnnounce().message.value).toBe('DEV-0003 moved back to SPRINT-0002');
    });

    it('sends the hash the move gave the ticket after a reload put another hash on the card', async () => {
      const toast = await sent();
      useBoard().tickets.value = useBoard().tickets.value.map((t) =>
        t.code === 'DEV-0003' ? { ...t, hash: 'reloaded' } : t,
      );
      await toast.action.run();
      expect(editTicket).toHaveBeenCalledWith('DEV-0003', { sprint: 'SPRINT-0002' }, 'saved');
    });

    it('focuses the row above the done ticket when it was the last row of its group', async () => {
      document.body.innerHTML = '<button data-row="DEV-0001"></button><button data-row="DEV-0002"></button>';
      await usePlanningRowMoves().moveToGroup('DEV-0003', usePlanningGroups().backlog);
      await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-row="DEV-0002"]')));
    });

    it('focuses the group chevron when the done ticket was the last row of its group', async () => {
      useBoard().tickets.value = useBoard().tickets.value.filter((t) => !['DEV-0001', 'DEV-0002'].includes(t.code));
      document.body.innerHTML = '<article data-group="SPRINT-0002"><button data-chevron></button></article>';
      await usePlanningRowMoves().moveToGroup('DEV-0003', usePlanningGroups().backlog);
      await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-chevron]')));
    });

    it('shows the conflict text and settles the card on a 409', async () => {
      const toast = await sent();
      editTicket.mockRejectedValue(Object.assign(new Error('changed'), { status: 409 }));
      getTicket.mockResolvedValue(ticket('DEV-0003', { column: 'done', points: 2, hash: 'fresh' }));
      await toast.action.run();
      expect(sprintOf('DEV-0003')).toBeFalsy();
      expect(getTicket).toHaveBeenCalledWith('DEV-0003');
      expect(toasts().at(-1)).toEqual(['DEV-0003 changed elsewhere. Its row is up to date; move it again.', 'warning']);
    });
  });

  it('sends nothing for a closed sprint', async () => {
    const closed = usePlanningGroups().closed.value[0];
    await usePlanningRowMoves().moveToGroup('DEV-0007', closed);
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()[0][1]).toBe('warning');
  });

  it('does nothing when the target is the ticket group and no place is named', async () => {
    await usePlanningRowMoves().moveToGroup('DEV-0001', group('SPRINT-0002'));
    expect(editTicket).not.toHaveBeenCalled();
    expect(moveTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([]);
  });

  it('sends the sprint and the position in one edit', async () => {
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0003'), 1);
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(editTicket).toHaveBeenCalledWith('DEV-0007', { sprint: 'SPRINT-0003', position: 1 }, 'DEV-0007-h');
    expect(moveTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['Moved DEV-0007 to SPRINT-0003', 'success']]);
  });

  it('sends the sprint alone for no position or for a target with no rows', async () => {
    const { moveToGroup } = usePlanningRowMoves();
    await moveToGroup('DEV-0007', group('SPRINT-0003'), null);
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0007', { sprint: 'SPRINT-0003' }, 'DEV-0007-h');
    useBoard().tickets.value = useBoard().tickets.value.filter((t) => t.sprint !== 'SPRINT-0003');
    await moveToGroup('DEV-0006', group('SPRINT-0003'), 0);
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0006', { sprint: 'SPRINT-0003' }, 'DEV-0006-h');
  });

  it('sends no position for a done ticket sent to the backlog and keeps the Undo toast', async () => {
    await usePlanningRowMoves().moveToGroup('DEV-0003', usePlanningGroups().backlog, 0);
    expect(editTicket).toHaveBeenCalledWith('DEV-0003', { sprint: '' }, 'DEV-0003-h');
    expect(useToast().toasts.value[0].action.label).toBe('Undo');
  });

  it('puts the card back, fetches the ticket and says so on a conflict', async () => {
    editTicket.mockRejectedValue(Object.assign(new Error('changed'), { status: 409 }));
    getTicket.mockResolvedValue(ticket('DEV-0007', { points: 1, title: 'Fresh', hash: 'fresh' }));
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(sprintOf('DEV-0007')).toBeUndefined();
    expect(getTicket).toHaveBeenCalledWith('DEV-0007');
    expect(useBoard().tickets.value.find((t) => t.code === 'DEV-0007')).toMatchObject({
      title: 'Fresh',
      hash: 'fresh',
    });
    const text = 'DEV-0007 changed elsewhere. Its row is up to date; move it again.';
    expect(toasts()).toEqual([[text, 'warning']]);
    expect(useAnnounce().message.value).toBe(text);
  });

  it('focuses the row of the ticket after a refused or conflicting move', async () => {
    document.body.innerHTML = '<button data-row="DEV-0007"></button>';
    editTicket.mockRejectedValueOnce(Object.assign(new Error('sprint is closed'), { status: 422 }));
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0003'));
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-row="DEV-0007"]')));
    document.querySelector('[data-row]').blur();
    editTicket.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409 }));
    getTicket.mockResolvedValue(ticket('DEV-0007', { points: 1, hash: 'fresh' }));
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0003'));
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-row="DEV-0007"]')));
  });

  it('sends the hash the first move produced when the same ticket is moved again before it is answered', async () => {
    const { moveToGroup } = usePlanningRowMoves();
    const first = moveToGroup('DEV-0007', group('SPRINT-0003'));
    const second = moveToGroup('DEV-0007', group('SPRINT-0002'));
    await Promise.all([first, second]);
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0007', { sprint: 'SPRINT-0003' }, 'DEV-0007-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0007', { sprint: 'SPRINT-0002' }, 'saved');
  });

  it('shows the fresh points on the card after a conflict, and a second attempt sends the new hash', async () => {
    editTicket.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409 }));
    getTicket.mockResolvedValue(ticket('DEV-0007', { points: 2, hash: 'fresh' }));
    const { moveToGroup } = usePlanningRowMoves();
    await moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(useBoard().tickets.value.find((t) => t.code === 'DEV-0007')).toMatchObject({ points: 2, hash: 'fresh' });
    await moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0007', { sprint: 'SPRINT-0003' }, 'fresh');
    expect(sprintOf('DEV-0007')).toBe('SPRINT-0003');
  });

  it('restores the card and announces the reason when the server refuses', async () => {
    editTicket.mockRejectedValue(Object.assign(new Error('sprint is closed'), { status: 422 }));
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(sprintOf('DEV-0007')).toBeUndefined();
    expect(toasts()).toEqual([['sprint is closed', 'warning']]);
    expect(useAnnounce().message.value).toBe('sprint is closed');
  });

  it('focuses the row of the moved ticket in its new place', async () => {
    document.body.innerHTML = '<button data-row="DEV-0007"></button>';
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0003'));
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-row="DEV-0007"]')));
  });

  it('sends nothing to a reader', async () => {
    seed(false);
    const { moveToGroup, reorder, toEdge } = usePlanningRowMoves();
    await moveToGroup('DEV-0007', group('SPRINT-0003'));
    await reorder('DEV-0004', 1);
    await toEdge('DEV-0004', 'bottom');
    expect(editTicket).not.toHaveBeenCalled();
    expect(moveTicket).not.toHaveBeenCalled();
  });
});

describe('settling a conflict', () => {
  it('is returned and warns by default', async () => {
    getTicket.mockResolvedValue(ticket('DEV-0001', { title: 'Fresh', hash: 'fresh' }));
    const { settleConflict } = usePlanningRowMoves();
    expect(settleConflict).toBeTypeOf('function');
    await settleConflict('DEV-0001');
    expect(toasts()).toEqual([['DEV-0001 changed elsewhere. Its row is up to date; move it again.', 'warning']]);
  });

  it('refreshes the card and stays silent with warn off', async () => {
    useAnnounce().message.value = '';
    getTicket.mockResolvedValue(ticket('DEV-0001', { title: 'Fresh', hash: 'fresh' }));
    await usePlanningRowMoves().settleConflict('DEV-0001', { warn: false });
    expect(getTicket).toHaveBeenCalledWith('DEV-0001');
    expect(useBoard().tickets.value.find((t) => t.code === 'DEV-0001')).toMatchObject({
      title: 'Fresh',
      hash: 'fresh',
    });
    expect(toasts()).toEqual([]);
    expect(useAnnounce().message.value).toBe('');
  });
});

describe('reordering inside a group', () => {
  it('sends the position in one edit with the card hash and says where the ticket went', async () => {
    await usePlanningRowMoves().reorder('DEV-0004', 1);
    expect(editTicket).toHaveBeenCalledWith('DEV-0004', { position: 1 }, 'DEV-0004-h');
    expect(moveTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['Moved DEV-0004 to position 2 in SPRINT-0003', 'success']]);
    expect(useAnnounce().message.value).toBe('DEV-0004 moved to position 2 of 2 in SPRINT-0003');
  });

  it('names the backlog', async () => {
    await usePlanningRowMoves().reorder('DEV-0006', 1);
    expect(toasts()).toEqual([['Moved DEV-0006 to position 2 in the backlog', 'success']]);
    expect(useAnnounce().message.value).toBe('DEV-0006 moved to position 2 of 2 in the backlog');
  });

  it('places a ticket above a row of another column', async () => {
    await usePlanningRowMoves().reorder('DEV-0002', 0);
    expect(editTicket).toHaveBeenCalledWith('DEV-0002', { position: 0 }, 'DEV-0002-h');
    expect(
      usePlanningGroups()
        .rowsFor(group('SPRINT-0002'))
        .map((t) => t.code)[0],
    ).toBe('DEV-0002');
  });

  it('sends nothing for the place the ticket already has and focuses its row', async () => {
    document.body.innerHTML = '<button data-row="DEV-0004"></button>';
    await usePlanningRowMoves().reorder('DEV-0004', 0);
    expect(editTicket).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.querySelector('[data-row]'));
  });

  it('sends a second reorder of a ticket with the hash of the first answer', async () => {
    const { reorder } = usePlanningRowMoves();
    const first = reorder('DEV-0004', 1);
    const second = reorder('DEV-0004', 0);
    await Promise.all([first, second]);
    expect(editTicket).toHaveBeenNthCalledWith(1, 'DEV-0004', { position: 1 }, 'DEV-0004-h');
    expect(editTicket).toHaveBeenNthCalledWith(2, 'DEV-0004', { position: 0 }, 'saved');
  });

  it('puts the ranks back, fetches the ticket and says so on a conflict', async () => {
    editTicket.mockRejectedValue(Object.assign(new Error('changed'), { status: 409 }));
    getTicket.mockResolvedValue(ticket('DEV-0004', { sprint: 'SPRINT-0003', hash: 'fresh' }));
    await usePlanningRowMoves().reorder('DEV-0004', 1);
    expect(getTicket).toHaveBeenCalledWith('DEV-0004');
    expect(useBoard().tickets.value.find((t) => t.code === 'DEV-0004').rank).toBeUndefined();
    expect(toasts()).toEqual([['DEV-0004 changed elsewhere. Its row is up to date; move it again.', 'warning']]);
  });

  it('announces nothing when the server refuses the reorder', async () => {
    useAnnounce().message.value = '';
    editTicket.mockRejectedValue(new Error('cannot reorder'));
    await usePlanningRowMoves().reorder('DEV-0004', 1);
    expect(useAnnounce().message.value).toBe('cannot reorder');
    expect(toasts()).toEqual([['cannot reorder', 'warning']]);
  });

  it('moves to the last and first place of the group, and does nothing at the edge', async () => {
    const { toEdge } = usePlanningRowMoves();
    await toEdge('DEV-0004', 'bottom');
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0004', { position: 1 }, 'DEV-0004-h');
    await toEdge('DEV-0004', 'bottom');
    expect(editTicket).toHaveBeenCalledTimes(1);
    await toEdge('DEV-0004', 'top');
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0004', { position: 0 }, 'saved');
    await toEdge('DEV-0004', 'top');
    expect(editTicket).toHaveBeenCalledTimes(2);
  });

  it('counts the whole group for the edges, whatever the columns', async () => {
    const { toEdge } = usePlanningRowMoves();
    await toEdge('DEV-0001', 'top');
    expect(editTicket).not.toHaveBeenCalled();
    await toEdge('DEV-0002', 'top');
    expect(editTicket).toHaveBeenCalledWith('DEV-0002', { position: 0 }, 'DEV-0002-h');
    await toEdge('DEV-0001', 'bottom');
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0001', { position: 2 }, 'DEV-0001-h');
  });
});

describe('the toast of a move to the top or bottom of a group', () => {
  it('names a planned sprint and the backlog', async () => {
    const { toEdge } = usePlanningRowMoves();
    await toEdge('DEV-0005', 'top');
    expect(toasts().at(-1)).toEqual(['Moved DEV-0005 to the top of SPRINT-0003', 'success']);
    await toEdge('DEV-0005', 'bottom');
    expect(toasts().at(-1)).toEqual(['Moved DEV-0005 to the bottom of SPRINT-0003', 'success']);
    await toEdge('DEV-0006', 'bottom');
    expect(toasts().at(-1)).toEqual(['Moved DEV-0006 to the bottom of the backlog', 'success']);
  });

  it('names the active sprint by its code', async () => {
    await usePlanningRowMoves().toEdge('DEV-0002', 'top');
    expect(toasts().at(-1)).toEqual(['Moved DEV-0002 to the top of SPRINT-0002', 'success']);
  });
});

describe('Alt with Up or Down on a row', () => {
  const press = (code, name, extra = {}) => {
    document.body.innerHTML = `<button data-row="${code}"></button><button class="other"></button>`;
    const e = {
      target: document.querySelector('[data-row]'),
      key: name,
      altKey: true,
      preventDefault: vi.fn(),
      ...extra,
    };
    return { e, run: () => usePlanningRowMoves().onMoveKey(e) };
  };
  const rows = (code) =>
    usePlanningGroups()
      .rowsFor(group(code))
      .map((t) => t.code);

  beforeEach(() => {
    localStorage.clear();
  });

  it('moves down one place and announces it', async () => {
    const { e, run } = press('DEV-0004', 'ArrowDown');
    await run();
    expect(e.preventDefault).toHaveBeenCalled();
    expect(editTicket).toHaveBeenCalledWith('DEV-0004', { position: 1 }, 'DEV-0004-h');
    expect(useAnnounce().message.value).toBe('DEV-0004 moved to position 2 of 2 in SPRINT-0003');
  });

  it('moves one place across a column boundary', async () => {
    await press('DEV-0002', 'ArrowUp').run();
    expect(editTicket).toHaveBeenCalledWith('DEV-0002', { position: 0 }, 'DEV-0002-h');
    expect(moveTicket).not.toHaveBeenCalled();
    expect(useAnnounce().message.value).toBe('DEV-0002 moved to position 1 of 3 in SPRINT-0002');
  });

  it('moves the first row of a group to the end of the previous shown group', async () => {
    await press('DEV-0004', 'ArrowUp').run();
    expect(editTicket).toHaveBeenCalledWith('DEV-0004', { sprint: 'SPRINT-0002', position: 3 }, 'DEV-0004-h');
    expect(sprintOf('DEV-0004')).toBe('SPRINT-0002');
    expect(rows('SPRINT-0002').at(-1)).toBe('DEV-0004');
  });

  it('moves the last row of a group to the start of the next', async () => {
    await press('DEV-0005', 'ArrowDown').run();
    expect(editTicket).toHaveBeenCalledWith('DEV-0005', { sprint: '', position: 0 }, 'DEV-0005-h');
    expect(sprintOf('DEV-0005')).toBe('');
    expect(usePlanningGroups().rowsFor(usePlanningGroups().backlog)[0].code).toBe('DEV-0005');
  });

  it('sends a done ticket at the last row of the last planned sprint to the backlog with Undo', async () => {
    useBoard().tickets.value.find((t) => t.code === 'DEV-0005').column = 'done';
    await press('DEV-0005', 'ArrowDown').run();
    expect(editTicket).toHaveBeenCalledWith('DEV-0005', { sprint: '' }, 'DEV-0005-h');
    expect(useToast().toasts.value[0].action.label).toBe('Undo');
  });

  it('skips a collapsed group', async () => {
    const { usePlanningCollapse } = await import('@/composables/usePlanningCollapse.js');
    const { toggle } = usePlanningCollapse();
    toggle(group('SPRINT-0003'));
    await press('DEV-0003', 'ArrowDown').run();
    expect(editTicket).toHaveBeenCalledWith('DEV-0003', { sprint: '' }, 'DEV-0003-h');
    toggle(group('SPRINT-0003'));
  });

  it('does nothing for the row of a closed sprint', async () => {
    const { e, run } = press('DEV-0009', 'ArrowDown');
    await run();
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(editTicket).not.toHaveBeenCalled();
  });

  it('announces the first and the last ticket of the page', async () => {
    useBoard().tickets.value = useBoard().tickets.value.filter((t) => t.sprint !== 'SPRINT-0002');
    useSprints().sprints.value = useSprints().sprints.value.filter((s) => s.state !== 'active');
    await press('DEV-0004', 'ArrowUp').run();
    expect(useAnnounce().message.value).toBe('DEV-0004 is the first ticket');
    await press('DEV-0007', 'ArrowDown').run();
    expect(useAnnounce().message.value).toBe('DEV-0007 is the last ticket');
    expect(editTicket).not.toHaveBeenCalled();
  });

  it.each([{ shiftKey: true }, { ctrlKey: true }, { metaKey: true }, { altKey: false }])(
    'ignores a key with %o',
    async (extra) => {
      const { e, run } = press('DEV-0004', 'ArrowDown', extra);
      await run();
      expect(e.preventDefault).not.toHaveBeenCalled();
      expect(moveTicket).not.toHaveBeenCalled();
    },
  );

  it('ignores a target that is not a row button, and other keys', async () => {
    document.body.innerHTML = '<button data-row="DEV-0004"></button><button class="other"></button>';
    const outside = {
      target: document.querySelector('.other'),
      key: 'ArrowDown',
      altKey: true,
      preventDefault: vi.fn(),
    };
    await usePlanningRowMoves().onMoveKey(outside);
    expect(outside.preventDefault).not.toHaveBeenCalled();
    const left = press('DEV-0004', 'ArrowLeft');
    await left.run();
    expect(left.e.preventDefault).not.toHaveBeenCalled();
    expect(moveTicket).not.toHaveBeenCalled();
  });

  it('does nothing for a reader', async () => {
    seed(false);
    const { e, run } = press('DEV-0004', 'ArrowDown');
    await run();
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(moveTicket).not.toHaveBeenCalled();
  });

  it('puts focus on the row button after a move', async () => {
    document.body.innerHTML = '<button data-row="DEV-0004"></button>';
    const target = document.querySelector('[data-row]');
    await usePlanningRowMoves().onMoveKey({ target, key: 'ArrowDown', altKey: true, preventDefault: () => {} });
    expect(document.activeElement).toBe(target);
  });
});

describe('moving by the view of the page', () => {
  beforeEach(() => {
    usePlanningView().sort.doneLast = true;
  });

  const press = (code, name) => {
    document.body.innerHTML = `<button data-row="${code}"></button>`;
    return usePlanningRowMoves().onMoveKey({
      target: document.querySelector('[data-row]'),
      key: name,
      altKey: true,
      preventDefault: vi.fn(),
    });
  };
  const rank = (code, value) => {
    useBoard().tickets.value.find((t) => t.code === code).rank = value;
  };

  it('moves a sorted ticket straight into the next group, keeping its rank', async () => {
    usePlanningView().pickSort('priority');
    await press('DEV-0002', 'ArrowDown');
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(editTicket).toHaveBeenCalledWith('DEV-0002', { sprint: 'SPRINT-0003' }, 'DEV-0002-h');
  });

  it('says it is the last ticket when a sorted ticket has no next group', async () => {
    usePlanningView().pickSort('priority');
    await press('DEV-0006', 'ArrowDown');
    expect(useAnnounce().message.value).toBe('DEV-0006 is the last ticket');
    expect(editTicket).not.toHaveBeenCalled();
  });

  it('steps within the open part and leaves it into the next group', async () => {
    await press('DEV-0002', 'ArrowDown');
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(editTicket).toHaveBeenCalledWith('DEV-0002', { sprint: 'SPRINT-0003', position: 0 }, 'DEV-0002-h');
    editTicket.mockClear();
    await press('DEV-0003', 'ArrowUp');
    expect(useAnnounce().message.value).toBe('DEV-0003 is the first ticket');
    expect(editTicket).not.toHaveBeenCalled();
  });

  it("moves to the top or bottom of the ticket's part", async () => {
    rank('DEV-0001', 1024);
    rank('DEV-0003', 1536);
    rank('DEV-0002', 2048);
    const { toEdge } = usePlanningRowMoves();
    await toEdge('DEV-0001', 'bottom');
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(editTicket).toHaveBeenCalledWith('DEV-0001', { position: 2 }, 'DEV-0001-h');
    editTicket.mockClear();
    await toEdge('DEV-0003', 'top');
    expect(editTicket).not.toHaveBeenCalled();
  });

  it('does nothing for top or bottom while sorted', async () => {
    usePlanningView().pickSort('priority');
    await usePlanningRowMoves().toEdge('DEV-0001', 'bottom');
    expect(editTicket).not.toHaveBeenCalled();
  });
});

describe('announcements and live changes', () => {
  it('announces the receiving tally for a move to a planned sprint, the backlog and the active sprint', async () => {
    const { moveToGroup } = usePlanningRowMoves();
    await moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(useAnnounce().message.value).toBe('DEV-0007 moved to SPRINT-0003, which now has 3 tickets and 3 points');
    await moveToGroup('DEV-0007', usePlanningGroups().backlog);
    expect(useAnnounce().message.value).toBe('DEV-0007 moved to the backlog, which now has 2 tickets and 5 points');
    await moveToGroup('DEV-0007', group('SPRINT-0002'));
    expect(useAnnounce().message.value).toBe('DEV-0007 moved to SPRINT-0002, which now has 4 tickets and 11 points');
  });

  it('recomputes the rows and tallies when a ticket changes in the store', () => {
    const { rowsFor, tally } = usePlanningGroups();
    const target = group('SPRINT-0003');
    const other = useBoard().tickets.value.find((t) => t.code === 'DEV-0007');
    expect(tally(rowsFor(target))).toBe('2 tickets, 2 points');
    other.sprint = 'SPRINT-0003';
    other.points = 8;
    expect(rowsFor(target).map((t) => t.code)).toEqual(['DEV-0004', 'DEV-0005', 'DEV-0007']);
    expect(tally(rowsFor(target))).toBe('3 tickets, 10 points');
    other.column = 'in-progress';
    expect(rowsFor(target).map((t) => t.code)).toEqual(['DEV-0004', 'DEV-0005', 'DEV-0007']);
    other.column = 'backlog';
    expect(rowsFor(target).map((t) => t.code)).toEqual(['DEV-0004', 'DEV-0005', 'DEV-0007']);
  });

  it('sends no request from any path for a reader', async () => {
    seed(false);
    const { moveToGroup, reorder, toEdge, onMoveKey } = usePlanningRowMoves();
    document.body.innerHTML = '<button data-row="DEV-0004"></button>';
    await moveToGroup('DEV-0003', usePlanningGroups().backlog);
    await moveToGroup('DEV-0007', group('SPRINT-0003'));
    await reorder('DEV-0004', 1);
    await toEdge('DEV-0004', 'bottom');
    await onMoveKey({
      target: document.querySelector('[data-row]'),
      key: 'ArrowDown',
      altKey: true,
      preventDefault() {},
    });
    expect(editTicket).not.toHaveBeenCalled();
    expect(moveTicket).not.toHaveBeenCalled();
  });
});

describe('showing where a moved row went', () => {
  const press = (code, name) => {
    document.body.innerHTML = `<button data-row="${code}"></button>`;
    return usePlanningRowMoves().onMoveKey({
      target: document.querySelector('[data-row]'),
      key: name,
      altKey: true,
      preventDefault: vi.fn(),
    });
  };

  it('runs for Move to the top and Move to the bottom, naming the moved ticket', async () => {
    await usePlanningRowMoves().toEdge('DEV-0005', 'top');
    expect(captured).toHaveBeenCalledTimes(1);
    expect(played).toHaveBeenCalledWith('DEV-0005');
    await usePlanningRowMoves().toEdge('DEV-0005', 'bottom');
    expect(played).toHaveBeenCalledTimes(2);
  });

  it('runs for Alt with Up inside a group and across into the previous group', async () => {
    await press('DEV-0005', 'ArrowUp');
    expect(played).toHaveBeenCalledWith('DEV-0005');
    played.mockClear();
    await press('DEV-0004', 'ArrowUp');
    expect(played).toHaveBeenCalledWith('DEV-0004');
  });

  it('runs for a move to a group the row menu asks for', async () => {
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0003'), null, { animate: true });
    expect(played).toHaveBeenCalledWith('DEV-0007');
  });

  it('does not run for a drag inside a group or into another group', async () => {
    await usePlanningRowMoves().reorder('DEV-0005', 0);
    await usePlanningRowMoves().moveToGroup('DEV-0007', group('SPRINT-0003'), 1);
    await usePlanningRowMoves().moveToGroup('DEV-0006', group('SPRINT-0003'), null);
    expect(captured).not.toHaveBeenCalled();
    expect(played).not.toHaveBeenCalled();
  });

  it('does not run again when the server refuses the move and the rows go back', async () => {
    editTicket.mockRejectedValue(new Error('no'));
    await usePlanningRowMoves().toEdge('DEV-0005', 'top');
    expect(played).toHaveBeenCalledTimes(1);
  });

  it('runs nothing for a move that does not happen', async () => {
    await usePlanningRowMoves().toEdge('DEV-0004', 'top');
    await usePlanningRowMoves().moveToGroup('DEV-0004', { code: 'SPRINT-0001', name: 'Old', state: 'closed' }, null, {
      animate: true,
    });
    expect(played).not.toHaveBeenCalled();
  });
});

describe('removing a row', () => {
  const rowsOf = (code) =>
    usePlanningGroups()
      .rowsFor(group(code))
      .map((t) => t.code);
  const drawRows = (code) => {
    document.body.innerHTML = `<article data-group="${code}"><button data-chevron></button>${rowsOf(code)
      .map((c) => `<button data-row="${c}"></button>`)
      .join('')}</article>`;
  };
  const leave = (code) => async () => {
    useBoard().tickets.value = useBoard().tickets.value.filter((t) => t.code !== code);
    return true;
  };
  const focused = () => document.activeElement;

  it('focuses the row that was below when the write succeeds', async () => {
    drawRows('SPRINT-0002');
    const [first, second] = rowsOf('SPRINT-0002');
    await usePlanningRowMoves().removeRow(first, leave(first));
    expect(focused()).toBe(document.querySelector(`[data-row="${second}"]`));
  });

  it('focuses the row above for the last row of its group', async () => {
    drawRows('SPRINT-0002');
    const rows = rowsOf('SPRINT-0002');
    const last = rows.at(-1);
    await usePlanningRowMoves().removeRow(last, leave(last));
    expect(focused()).toBe(document.querySelector(`[data-row="${rows.at(-2)}"]`));
  });

  it('focuses the group chevron when the row below left while the dialog was open', async () => {
    drawRows('SPRINT-0002');
    const [first, second] = rowsOf('SPRINT-0002');
    await usePlanningRowMoves().removeRow(first, async () => {
      document.querySelector(`[data-row="${second}"]`).remove();
      return leave(first)();
    });
    expect(focused()).toBe(document.querySelector('[data-group="SPRINT-0002"] [data-chevron]'));
  });

  it('focuses the group chevron for the only row', async () => {
    useBoard().tickets.value = useBoard().tickets.value.filter((t) => t.code !== 'DEV-0004');
    drawRows('SPRINT-0003');
    await usePlanningRowMoves().removeRow('DEV-0005', leave('DEV-0005'));
    expect(focused()).toBe(document.querySelector('[data-group="SPRINT-0003"] [data-chevron]'));
  });

  it('focuses the row itself when the write resolves false', async () => {
    drawRows('SPRINT-0002');
    const [first] = rowsOf('SPRINT-0002');
    await usePlanningRowMoves().removeRow(first, async () => false);
    expect(focused()).toBe(document.querySelector(`[data-row="${first}"]`));
    expect(rowsOf('SPRINT-0002')).toContain(first);
  });
});

describe('with a filter that hides rows', () => {
  // SPRINT-0002 holds DEV-0001, DEV-0002 and DEV-0003 in that order; only the codes named keep the filter's text.
  const filterTo = async (...codes) => {
    for (const t of useBoard().tickets.value) t.title = codes.includes(t.code) ? 'Cart' : 'Other';
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    usePlanningFilter().text.value = 'cart';
  };
  const press = (code, name) => {
    document.body.innerHTML = `<button data-row="${code}"></button>`;
    return usePlanningRowMoves().onMoveKey({
      target: document.querySelector('[data-row]'),
      key: name,
      altKey: true,
      preventDefault: vi.fn(),
    });
  };

  afterEach(async () => {
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    usePlanningFilter().text.value = '';
  });

  it('moves a row past a hidden row with Alt and Up', async () => {
    await filterTo('DEV-0001', 'DEV-0003');
    await press('DEV-0003', 'ArrowUp');
    expect(editTicket).toHaveBeenCalledWith('DEV-0003', { position: 0 }, 'DEV-0003-h');
  });

  it('leaves the group from the last shown row when a hidden row follows it', async () => {
    await filterTo('DEV-0001', 'DEV-0002');
    await press('DEV-0002', 'ArrowDown');
    expect(editTicket).toHaveBeenCalledWith('DEV-0002', { sprint: 'SPRINT-0003', position: 0 }, 'DEV-0002-h');
  });

  it('announces the place among the shown rows', async () => {
    await filterTo('DEV-0001', 'DEV-0003');
    await press('DEV-0003', 'ArrowUp');
    expect(useAnnounce().message.value).toBe('DEV-0003 moved to position 1 of 2 shown in SPRINT-0002');
  });

  it('announces the rank-order place when the write leaves the ticket hidden by the filter', async () => {
    await filterTo('DEV-0001', 'DEV-0003');
    editTicket.mockImplementation(async (code, fields) => ({
      ...useBoard().tickets.value.find((t) => t.code === code),
      ...fields,
      title: 'Other',
      hash: 'saved',
    }));
    await press('DEV-0003', 'ArrowUp');
    expect(useAnnounce().message.value).toBe('DEV-0003 moved to position 1 of 3 in SPRINT-0002');
  });

  it('announces only the group when the write moves the ticket out of it', async () => {
    await filterTo('DEV-0001', 'DEV-0003');
    editTicket.mockImplementation(async (code, fields) => ({
      ...useBoard().tickets.value.find((t) => t.code === code),
      ...fields,
      sprint: 'SPRINT-0003',
      hash: 'saved',
    }));
    await press('DEV-0003', 'ArrowUp');
    expect(useAnnounce().message.value).not.toContain('position 0');
  });

  it('leaves the group from its last shown row', async () => {
    await filterTo('DEV-0001', 'DEV-0003');
    await press('DEV-0003', 'ArrowDown');
    expect(editTicket).toHaveBeenCalledWith('DEV-0003', { sprint: 'SPRINT-0003', position: 0 }, 'DEV-0003-h');
  });

  describe('when a ticket leaves', () => {
    const draw = () => {
      document.body.innerHTML = `<article data-group="SPRINT-0002"><button data-chevron></button>${[
        'DEV-0001',
        'DEV-0002',
        'DEV-0003',
      ]
        .map((c) => `<button data-row="${c}"></button>`)
        .join('')}</article>`;
    };
    const leave = (code) => async () => {
      useBoard().tickets.value = useBoard().tickets.value.filter((t) => t.code !== code);
      return true;
    };
    const focused = () => document.activeElement?.dataset;

    it('focuses the next shown row, skipping a hidden one', async () => {
      await filterTo('DEV-0001', 'DEV-0003');
      draw();
      await usePlanningRowMoves().removeRow('DEV-0001', leave('DEV-0001'));
      expect(focused().row).toBe('DEV-0003');
    });

    it('focuses the previous shown row when none is below', async () => {
      await filterTo('DEV-0001', 'DEV-0003');
      draw();
      await usePlanningRowMoves().removeRow('DEV-0003', leave('DEV-0003'));
      expect(focused().row).toBe('DEV-0001');
    });

    it('focuses the chevron when no other row is shown', async () => {
      await filterTo('DEV-0001');
      draw();
      await usePlanningRowMoves().removeRow('DEV-0001', leave('DEV-0001'));
      expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
    });
  });
});
