// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprints } from '@/composables/useSprints.js';

const columns = [
  { name: 'backlog' },
  { name: 'todo' },
  { name: 'done', resolved: true },
  { name: 'archived', resolved: true, hidden: true },
];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

function seed() {
  useMeta().meta.value = { columns };
  useSprints().sprints.value = [
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
    { code: 'SPRINT-0001', state: 'closed', name: 'Old' },
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0004', state: 'planned', name: 'Later' },
    { code: 'SPRINT-0000', state: 'closed', name: 'Older' },
  ];
  useBoard().tickets.value = [
    ticket('DEV-0010', { sprint: 'SPRINT-0002', points: 5 }),
    ticket('DEV-0009', { sprint: 'SPRINT-0002', column: 'done', points: 3 }),
    ticket('DEV-0011', { sprint: 'SPRINT-0003' }),
    ticket('DEV-0012', { sprint: 'SPRINT-0001', column: 'done', points: 2 }),
    ticket('DEV-0013', { points: 1 }),
    ticket('DEV-0014', { points: 4, column: 'todo' }),
    ticket('DEV-0015', { column: 'done' }),
    ticket('DEV-0016', { type: 'epic', points: 13 }),
    ticket('DEV-0017', { type: 'epic', sprint: 'SPRINT-0002', points: 8 }),
  ];
}

describe('the Planning groups', () => {
  beforeEach(seed);

  it('leaves epics out of every group', () => {
    const { backlog, rowsFor } = usePlanningGroups();
    const codes = [...rowsFor(backlog), ...rowsFor({ code: 'SPRINT-0002' })].map((t) => t.code);
    expect(codes).not.toContain('DEV-0016');
    expect(codes).not.toContain('DEV-0017');
  });

  it('leaves epics out of the tallies and the completion', () => {
    const { rowsFor, tally, completion } = usePlanningGroups();
    expect(tally(rowsFor({ code: 'SPRINT-0002' }))).toBe('2 tickets, 8 points');
    expect(completion('SPRINT-0002').points).toBe(5);
  });

  it('drops a ticket that becomes an epic', () => {
    const { backlog, rowsFor } = usePlanningGroups();
    expect(rowsFor(backlog).map((t) => t.code)).toContain('DEV-0013');
    useBoard().tickets.value.find((t) => t.code === 'DEV-0013').type = 'epic';
    expect(rowsFor(backlog).map((t) => t.code)).not.toContain('DEV-0013');
  });

  it('orders the sprints: the active one, the planned ones by code, the closed ones newest first', () => {
    const { active, planned, closed } = usePlanningGroups();
    expect(active.value.code).toBe('SPRINT-0002');
    expect(planned.value.map((s) => s.code)).toEqual(['SPRINT-0003', 'SPRINT-0004']);
    expect(closed.value.map((s) => s.code)).toEqual(['SPRINT-0001', 'SPRINT-0000']);
  });

  it('lists a sprint rows by code when none has a rank, and the open tickets of no sprint in the backlog', () => {
    const { planned, active, backlog, rowsFor } = usePlanningGroups();
    expect(rowsFor(active.value).map((t) => t.code)).toEqual(['DEV-0009', 'DEV-0010']);
    expect(rowsFor(planned.value[0]).map((t) => t.code)).toEqual(['DEV-0011']);
    expect(rowsFor(backlog).map((t) => t.code)).toEqual(['DEV-0013', 'DEV-0014']);
  });

  it('lists unranked rows by code, after the ranked rows', () => {
    const { active, rowsFor } = usePlanningGroups();
    useBoard().tickets.value = [
      ticket('DEV-0030', { sprint: 'SPRINT-0002', column: 'todo' }),
      ticket('DEV-0020', { sprint: 'SPRINT-0002', column: 'todo', rank: 1024 }),
      ticket('DEV-0010', { sprint: 'SPRINT-0002', column: 'todo' }),
    ];
    expect(rowsFor(active.value).map((t) => t.code)).toEqual(['DEV-0020', 'DEV-0010', 'DEV-0030']);
  });

  it("follows a sprint's rows by rank across columns", () => {
    const { active, rowsFor } = usePlanningGroups();
    useBoard().tickets.value = [
      ticket('DEV-0001', { sprint: 'SPRINT-0002', column: 'todo', rank: 2048 }),
      ticket('DEV-0002', { sprint: 'SPRINT-0002', column: 'done', rank: 1024 }),
    ];
    expect(rowsFor(active.value).map((t) => t.code)).toEqual(['DEV-0002', 'DEV-0001']);
  });

  describe('the planning order', () => {
    const sprint = (code, extra = {}) => ticket(code, { sprint: 'SPRINT-0002', column: 'todo', ...extra });

    it('lists ranked rows first by rank and then code, then the unranked by code', () => {
      const { active, rowsFor } = usePlanningGroups();
      useBoard().tickets.value = [
        sprint('DEV-0001'),
        sprint('DEV-0002', { column: 'backlog' }),
        sprint('DEV-0020', { rank: 2048 }),
        sprint('DEV-0003', { rank: 1024 }),
        sprint('DEV-0010', { rank: 2048 }),
      ];
      expect(rowsFor(active.value).map((t) => t.code)).toEqual([
        'DEV-0003',
        'DEV-0010',
        'DEV-0020',
        'DEV-0001',
        'DEV-0002',
      ]);
    });

    it('lists a group with no ranks by code', () => {
      const { active, rowsFor } = usePlanningGroups();
      useBoard().tickets.value = [sprint('DEV-0030'), sprint('DEV-0020', { column: 'backlog' }), sprint('DEV-0010')];
      expect(rowsFor(active.value).map((t) => t.code)).toEqual(['DEV-0010', 'DEV-0020', 'DEV-0030']);
    });

    it('follows a rank changed in the store', () => {
      const { active, rowsFor } = usePlanningGroups();
      const { tickets } = useBoard();
      tickets.value = [sprint('DEV-0001', { rank: 1024 }), sprint('DEV-0002', { rank: 2048 })];
      expect(rowsFor(active.value).map((t) => t.code)).toEqual(['DEV-0001', 'DEV-0002']);
      tickets.value = tickets.value.map((t) => (t.code === 'DEV-0002' ? { ...t, rank: 512 } : t));
      expect(rowsFor(active.value).map((t) => t.code)).toEqual(['DEV-0002', 'DEV-0001']);
    });

    it('applies the ranks inside each group alone', () => {
      const { active, backlog, rowsFor } = usePlanningGroups();
      useBoard().tickets.value = [
        sprint('DEV-0001'),
        sprint('DEV-0002'),
        ticket('DEV-0003', { rank: 1024 }),
        ticket('DEV-0004'),
        ticket('DEV-0005', { rank: 2048 }),
      ];
      expect(rowsFor(active.value).map((t) => t.code)).toEqual(['DEV-0001', 'DEV-0002']);
      expect(rowsFor(backlog).map((t) => t.code)).toEqual(['DEV-0003', 'DEV-0005', 'DEV-0004']);
    });
  });

  it('finds the group of a ticket, the backlog for one in no sprint', () => {
    const { groupOf, backlog } = usePlanningGroups();
    expect(groupOf('DEV-0010').code).toBe('SPRINT-0002');
    expect(groupOf('DEV-0013')).toBe(backlog);
    expect(groupOf('DEV-0015')).toBe(backlog);
  });

  it('lists the groups in page order with no closed sprint, and none without sprints', () => {
    const { groupsInOrder } = usePlanningGroups();
    expect(groupsInOrder().map((g) => g.code)).toEqual(['SPRINT-0002', 'SPRINT-0003', 'SPRINT-0004', 'backlog']);
    useSprints().sprints.value = [];
    expect(groupsInOrder()).toEqual([]);
  });

  it('works out the tally a group would show with a ticket added or removed', () => {
    const { active, planned, backlog, tallyAfter } = usePlanningGroups();
    expect(tallyAfter(planned.value[1], ['DEV-0014'], planned.value[1].code)).toBe('1 ticket, 4 points');
    expect(tallyAfter(planned.value[1], ['DEV-0011'], planned.value[1].code)).toBe('1 ticket, 0 points');
    expect(tallyAfter(active.value, ['DEV-0010'], backlog.code)).toBe('1 ticket, 3 points');
    expect(tallyAfter(backlog, ['DEV-0013'], planned.value[0].code)).toBe('1 ticket, 4 points');
  });

  it('counts every code: the target gains them and each other group loses its own', () => {
    const { active, planned, backlog, tallyAfter } = usePlanningGroups();
    const codes = ['DEV-0014', 'DEV-0010'];
    const to = planned.value[0].code;
    expect(tallyAfter(planned.value[0], codes, to)).toBe('3 tickets, 9 points');
    expect(tallyAfter(active.value, codes, to)).toBe('1 ticket, 3 points');
    expect(tallyAfter(backlog, codes, to)).toBe('1 ticket, 1 point');
  });

  it('leaves a done ticket out of the Backlog tally, which does not list it, and into a sprint tally', () => {
    useBoard().tickets.value = [
      ...useBoard().tickets.value,
      ticket('DEV-0099', { sprint: 'SPRINT-0002', column: 'done', points: 6 }),
    ];
    const { planned, backlog, rowsFor, tally, tallyAfter } = usePlanningGroups();
    expect(tallyAfter(backlog, ['DEV-0099'], backlog.code)).toBe(tally(rowsFor(backlog)));
    expect(tallyAfter(planned.value[0], ['DEV-0099'], planned.value[0].code)).toBe('2 tickets, 6 points');
  });

  it('tallies tickets and points, and counts a ticket without points as none', () => {
    const { active, planned, backlog, rowsFor, tally } = usePlanningGroups();
    expect(tally(rowsFor(active.value))).toBe('2 tickets, 8 points');
    expect(tally(rowsFor(planned.value[0]))).toBe('1 ticket, 0 points');
    expect(tally(rowsFor(backlog))).toBe('2 tickets, 5 points');
    expect(tally([ticket('X-1', { points: 1 })])).toBe('1 ticket, 1 point');
    expect(tally([])).toBe('0 tickets, 0 points');
  });

  it('plans a completion: the open tickets, their points and the lowest planned sprint', () => {
    const { completion } = usePlanningGroups();
    const plan = completion('SPRINT-0002');
    expect(plan.open.map((t) => t.code)).toEqual(['DEV-0010']);
    expect(plan.points).toBe(5);
    expect(plan.target.code).toBe('SPRINT-0003');
  });

  it('sends the open tickets to the backlog when no sprint is planned', () => {
    useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active', name: 'Now' }];
    expect(usePlanningGroups().completion('SPRINT-0002').target).toBeNull();
  });

  it('is quiet with only closed sprints, and has sprints once any exists', () => {
    const groups = usePlanningGroups();
    expect(groups.quiet.value).toBe(false);
    useSprints().sprints.value = [{ code: 'SPRINT-0001', state: 'closed', name: 'Old' }];
    expect(groups.quiet.value).toBe(true);
    expect(groups.hasSprints.value).toBe(true);
    useSprints().sprints.value = [];
    expect(groups.hasSprints.value).toBe(false);
  });

  it('follows a reload of the tickets and the sprints', () => {
    const { backlog, rowsFor } = usePlanningGroups();
    expect(rowsFor(backlog)).toHaveLength(2);
    useBoard().tickets.value = [ticket('DEV-0020')];
    expect(rowsFor(backlog).map((t) => t.code)).toEqual(['DEV-0020']);
  });
});
