// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningTargets } from '@/composables/usePlanningTargets.js';
import { useSprints } from '@/composables/useSprints.js';

beforeEach(() => {
  useMeta().meta.value = { columns: [{ name: 'todo' }], can_write: true };
  useSprints().sprints.value = [
    { code: 'SPRINT-0001', state: 'closed', name: 'Old' },
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0004', state: 'planned', name: 'Later' },
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
  ];
  useBoard().tickets.value = [];
});

describe('the Move to sprint list', () => {
  it('ticks the group the ticket is in, badges the active sprint and ends with the backlog after a separator', () => {
    const list = usePlanningTargets().targets({ code: 'SPRINT-0002' });
    expect(list.map((it) => it.key ?? 'separator')).toEqual([
      'to:SPRINT-0002',
      'to:SPRINT-0003',
      'to:SPRINT-0004',
      'separator',
      'to:backlog',
    ]);
    expect(list.map((it) => it.checked)).toEqual([true, false, false, undefined, false]);
    expect(list[0]).toMatchObject({ label: 'SPRINT-0002', badge: 'Active', role: 'menuitemradio' });
    expect(list[1].badge).toBeUndefined();
    expect(list.at(-1).label).toBe('Backlog');
  });

  it('ticks nothing for a selection, which has no group', () => {
    const list = usePlanningTargets().targets();
    expect(list.filter((it) => it.key).every((it) => it.checked === false)).toBe(true);
    expect(
      usePlanningTargets()
        .targets(null)
        .some((it) => it.checked),
    ).toBe(false);
  });

  it('finds the group a picked key names, and nothing for another key', () => {
    const { groupFor } = usePlanningTargets();
    expect(groupFor('to:SPRINT-0003').code).toBe('SPRINT-0003');
    expect(groupFor('to:backlog').code).toBe('backlog');
    expect(groupFor('to:SPRINT-0001')).toBeUndefined();
    expect(groupFor('top')).toBeUndefined();
  });

  it('never lists a closed sprint', () => {
    const keys = usePlanningTargets()
      .targets()
      .map((it) => it.key);
    expect(keys).not.toContain('to:SPRINT-0001');
  });
});
