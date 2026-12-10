// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprints } from '@/composables/useSprints.js';

const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

beforeEach(() => {
  useMeta().meta.value = { columns: [{ name: 'todo' }, { name: 'done', resolved: true }], can_write: true };
  useSprints().sprints.value = [
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
  ];
  useBoard().tickets.value = [
    ticket('DEV-0001', { sprint: 'SPRINT-0002', points: 5 }),
    ticket('DEV-0002', { sprint: 'SPRINT-0002', points: 3 }),
    ticket('DEV-0004', { sprint: 'SPRINT-0003', points: 2 }),
    ticket('DEV-0007', { points: 1 }),
    ticket('DEV-0008'),
  ];
  usePlanningDrag().end();
});

const rows = (code) => usePlanningGroups().rowsFor(code === 'backlog' ? usePlanningGroups().backlog : { code });

describe('the tally a heading shows while a ticket is dragged', () => {
  it('is the normal tally when no drag is in progress', () => {
    expect(usePlanningDrag().shownTally({ code: 'SPRINT-0002' }, rows('SPRINT-0002'))).toEqual({
      text: '2 tickets, 8 points',
      would: false,
    });
  });

  it('shows the source minus the ticket and the target plus it, both marked', () => {
    const { begin, over, shownTally } = usePlanningDrag();
    begin('DEV-0001', 'SPRINT-0002');
    over('SPRINT-0003');
    expect(shownTally({ code: 'SPRINT-0002' }, rows('SPRINT-0002'))).toEqual({
      text: '1 ticket, 3 points',
      would: true,
    });
    expect(shownTally({ code: 'SPRINT-0003' }, rows('SPRINT-0003'))).toEqual({
      text: '2 tickets, 7 points',
      would: true,
    });
  });

  it('shows the tally after the drop on every group the drag changes', () => {
    const { begin, over, shownTally } = usePlanningDrag();
    begin('DEV-0001', 'SPRINT-0002', ['DEV-0001', 'DEV-0007']);
    over('SPRINT-0003');
    expect(shownTally({ code: 'SPRINT-0002' }, rows('SPRINT-0002'))).toEqual({
      text: '1 ticket, 3 points',
      would: true,
    });
    expect(shownTally({ code: 'SPRINT-0003' }, rows('SPRINT-0003'))).toEqual({
      text: '3 tickets, 8 points',
      would: true,
    });
    expect(shownTally({ code: 'backlog' }, rows('backlog'))).toEqual({ text: '1 ticket, 0 points', would: true });
  });

  it('fades the codes of a selection drag only', () => {
    const { begin, end, isFaded } = usePlanningDrag();
    expect(isFaded('DEV-0001')).toBe(false);
    begin('DEV-0001', 'SPRINT-0002');
    expect(isFaded('DEV-0001')).toBe(false);
    begin('DEV-0001', 'SPRINT-0002', ['DEV-0001', 'DEV-0007']);
    expect(isFaded('DEV-0007')).toBe(true);
    expect(isFaded('DEV-0002')).toBe(false);
    end();
    expect(isFaded('DEV-0007')).toBe(false);
  });

  it('leaves a group the drag does not involve as it was', () => {
    const { begin, over, shownTally } = usePlanningDrag();
    begin('DEV-0001', 'SPRINT-0002');
    over('SPRINT-0003');
    expect(shownTally({ code: 'backlog' }, rows('backlog'))).toEqual({ text: '2 tickets, 1 point', would: false });
  });

  it('changes nothing while the ticket is over its own group', () => {
    const { begin, over, shownTally } = usePlanningDrag();
    begin('DEV-0001', 'SPRINT-0002');
    expect(shownTally({ code: 'SPRINT-0002' }, rows('SPRINT-0002')).would).toBe(false);
    over('SPRINT-0003');
    over('SPRINT-0002');
    expect(shownTally({ code: 'SPRINT-0003' }, rows('SPRINT-0003')).would).toBe(false);
  });

  it('goes back to the normal tally when the drag ends', () => {
    const { begin, over, end, shownTally } = usePlanningDrag();
    begin('DEV-0001', 'SPRINT-0002');
    over('SPRINT-0003');
    end();
    expect(shownTally({ code: 'SPRINT-0003' }, rows('SPRINT-0003')).would).toBe(false);
  });

  it('changes the count and not the points for a ticket with no points', () => {
    const { begin, over, shownTally } = usePlanningDrag();
    begin('DEV-0008', 'backlog');
    over('SPRINT-0003');
    expect(shownTally({ code: 'SPRINT-0003' }, rows('SPRINT-0003')).text).toBe('2 tickets, 2 points');
    expect(shownTally({ code: 'backlog' }, rows('backlog')).text).toBe('1 ticket, 1 point');
  });
});
