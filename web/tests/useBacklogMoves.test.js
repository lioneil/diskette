// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { editTicket, getTicket, moveTicket } from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBacklogMoves } from '@/composables/useBacklogMoves.js';
import { useBoard } from '@/composables/useBoard.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprints } from '@/composables/useSprints.js';
import { useToast } from '@/composables/useToast.js';

vi.mock('@/api/tickets.js', () => ({ editTicket: vi.fn(), getTicket: vi.fn(), moveTicket: vi.fn() }));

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
  useBacklogMoves &&
  usePlanningGroups()
    .groupsInOrder()
    .find((g) => g.code === code);
const sprintOf = (code) => useBoard().tickets.value.find((t) => t.code === code).sprint;
const order = (column) =>
  useBoard()
    .tickets.value.filter((t) => t.column === column)
    .map((t) => t.code);

beforeEach(async () => {
  vi.resetAllMocks();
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
    const { moveToGroup } = useBacklogMoves();
    const done = moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(sprintOf('DEV-0007')).toBe('SPRINT-0003');
    await done;
    expect(editTicket).toHaveBeenCalledWith('DEV-0007', { sprint: 'SPRINT-0003' }, 'DEV-0007-h');
    expect(moveTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['Moved DEV-0007 to SPRINT-0003', 'success']]);
    expect(useAnnounce().message.value).toBe('DEV-0007 moved to SPRINT-0003, which now has 3 tickets and 3 points');
  });

  it('sends an empty sprint for the backlog', async () => {
    await useBacklogMoves().moveToGroup('DEV-0004', usePlanningGroups().backlog);
    expect(editTicket).toHaveBeenCalledWith('DEV-0004', { sprint: '' }, 'DEV-0004-h');
    expect(toasts()).toEqual([['Moved DEV-0004 to the backlog', 'success']]);
    expect(useAnnounce().message.value).toBe('DEV-0004 moved to the backlog, which now has 3 tickets and 5 points');
  });

  it('adds to the active sprint and says its new total', async () => {
    await useBacklogMoves().moveToGroup('DEV-0007', group('SPRINT-0002'));
    expect(toasts()).toEqual([['Added DEV-0007 to the active sprint SPRINT-0002, now 11 points', 'success']]);
  });

  it('removes from the active sprint and says its new total', async () => {
    await useBacklogMoves().moveToGroup('DEV-0001', group('SPRINT-0003'));
    expect(toasts()).toEqual([['Removed DEV-0001 from the active sprint SPRINT-0002, now 5 points', 'success']]);
  });

  it('sends nothing for a done ticket sent to the backlog, and says why', async () => {
    await useBacklogMoves().moveToGroup('DEV-0003', usePlanningGroups().backlog);
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([['DEV-0003 is done and cannot go to the backlog', 'warning']]);
    expect(useAnnounce().message.value).toBe('DEV-0003 is done and cannot go to the backlog');
  });

  it('sends nothing for a closed sprint', async () => {
    const closed = usePlanningGroups().closed.value[0];
    await useBacklogMoves().moveToGroup('DEV-0007', closed);
    expect(editTicket).not.toHaveBeenCalled();
    expect(toasts()[0][1]).toBe('warning');
  });

  it('does nothing when the target is the ticket group and no place is named', async () => {
    await useBacklogMoves().moveToGroup('DEV-0001', group('SPRINT-0002'));
    expect(editTicket).not.toHaveBeenCalled();
    expect(moveTicket).not.toHaveBeenCalled();
    expect(toasts()).toEqual([]);
  });

  it('follows the sprint write with the order write for a place, with no second toast', async () => {
    await useBacklogMoves().moveToGroup('DEV-0007', group('SPRINT-0003'), { after: 'DEV-0005' });
    expect(editTicket).toHaveBeenCalledTimes(1);
    expect(moveTicket).toHaveBeenCalledWith('DEV-0007', 'todo', 3, false);
    expect(toasts()).toEqual([['Moved DEV-0007 to SPRINT-0003', 'success']]);
  });

  it('puts the card back, fetches the ticket and says so on a conflict', async () => {
    editTicket.mockRejectedValue(Object.assign(new Error('changed'), { status: 409 }));
    getTicket.mockResolvedValue(ticket('DEV-0007', { points: 1, title: 'Fresh', hash: 'fresh' }));
    await useBacklogMoves().moveToGroup('DEV-0007', group('SPRINT-0003'));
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

  it('shows the fresh points on the card after a conflict, and a second attempt sends the new hash', async () => {
    editTicket.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409 }));
    getTicket.mockResolvedValue(ticket('DEV-0007', { points: 2, hash: 'fresh' }));
    const { moveToGroup } = useBacklogMoves();
    await moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(useBoard().tickets.value.find((t) => t.code === 'DEV-0007')).toMatchObject({ points: 2, hash: 'fresh' });
    await moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(editTicket).toHaveBeenLastCalledWith('DEV-0007', { sprint: 'SPRINT-0003' }, 'fresh');
    expect(sprintOf('DEV-0007')).toBe('SPRINT-0003');
  });

  it('sends only the sprint write for a drop into a group with no tickets', async () => {
    useBoard().tickets.value = useBoard().tickets.value.filter((t) => t.sprint !== 'SPRINT-0003');
    await useBacklogMoves().moveToGroup('DEV-0007', group('SPRINT-0003'), null);
    expect(editTicket).toHaveBeenCalledWith('DEV-0007', { sprint: 'SPRINT-0003' }, 'DEV-0007-h');
    expect(moveTicket).not.toHaveBeenCalled();
  });

  it('restores the card and announces the reason when the server refuses', async () => {
    editTicket.mockRejectedValue(Object.assign(new Error('sprint is closed'), { status: 422 }));
    await useBacklogMoves().moveToGroup('DEV-0007', group('SPRINT-0003'));
    expect(sprintOf('DEV-0007')).toBeUndefined();
    expect(toasts()).toEqual([['sprint is closed', 'warning']]);
    expect(useAnnounce().message.value).toBe('sprint is closed');
  });

  it('keeps the new group and toasts when the order write fails after the sprint write', async () => {
    moveTicket.mockRejectedValue(new Error('cannot reorder'));
    await useBacklogMoves().moveToGroup('DEV-0007', group('SPRINT-0003'), { after: 'DEV-0005' });
    expect(sprintOf('DEV-0007')).toBe('SPRINT-0003');
    expect(toasts()).toEqual([
      ['Moved DEV-0007 to SPRINT-0003', 'success'],
      ['cannot reorder', 'warning'],
    ]);
  });

  it('focuses the row of the moved ticket in its new place', async () => {
    document.body.innerHTML = '<button data-row="DEV-0007"></button>';
    await useBacklogMoves().moveToGroup('DEV-0007', group('SPRINT-0003'));
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-row="DEV-0007"]')));
  });

  it('sends nothing to a reader', async () => {
    seed(false);
    const { moveToGroup, reorder, toEdge } = useBacklogMoves();
    await moveToGroup('DEV-0007', group('SPRINT-0003'));
    await reorder('DEV-0004', 'DEV-0005', false);
    await toEdge('DEV-0004', 'bottom');
    expect(editTicket).not.toHaveBeenCalled();
    expect(moveTicket).not.toHaveBeenCalled();
  });
});

describe('reordering inside a group', () => {
  it('moves past a neighbor and announces the place among the column tickets of the group', async () => {
    await useBacklogMoves().reorder('DEV-0004', 'DEV-0005', false);
    expect(moveTicket).toHaveBeenCalledWith('DEV-0004', 'todo', 2, false);
    expect(order('todo')).toEqual(['DEV-0001', 'DEV-0005', 'DEV-0004', 'DEV-0007']);
    expect(useAnnounce().message.value).toBe('DEV-0004 moved to position 2 of 2 in Todo in SPRINT-0003');
  });

  it('moves up past a neighbor', async () => {
    await useBacklogMoves().reorder('DEV-0005', 'DEV-0004', true);
    expect(order('todo').indexOf('DEV-0005')).toBeLessThan(order('todo').indexOf('DEV-0004'));
    expect(useAnnounce().message.value).toBe('DEV-0005 moved to position 1 of 2 in Todo in SPRINT-0003');
  });

  it('moves to the last and first place of its column in the group, and does nothing at the edge', async () => {
    const { toEdge } = useBacklogMoves();
    await toEdge('DEV-0004', 'bottom');
    expect(moveTicket).toHaveBeenCalledTimes(1);
    expect(order('todo').indexOf('DEV-0004')).toBeGreaterThan(order('todo').indexOf('DEV-0005'));
    await toEdge('DEV-0004', 'bottom');
    expect(moveTicket).toHaveBeenCalledTimes(1);
    await toEdge('DEV-0004', 'top');
    expect(moveTicket).toHaveBeenCalledTimes(2);
    expect(order('todo').indexOf('DEV-0004')).toBeLessThan(order('todo').indexOf('DEV-0005'));
    await toEdge('DEV-0004', 'top');
    expect(moveTicket).toHaveBeenCalledTimes(2);
  });
});
