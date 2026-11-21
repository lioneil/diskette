// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintDays } from '@/composables/useSprintDays.js';
import { useSprintGroup } from '@/composables/useSprintGroup.js';

const { todayISO } = useSprintDays();
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

describe('a sprint group', () => {
  beforeEach(() => {
    useMeta().meta.value = { columns: [{ name: 'backlog' }, { name: 'done', resolved: true }] };
    useBoard().tickets.value = [
      ticket('DEV-0001', { sprint: 'SPRINT-0002', points: 5 }),
      ticket('DEV-0002', { sprint: 'SPRINT-0002', column: 'done', points: 3 }),
      ticket('DEV-0003'),
    ];
  });

  it('lists its rows', () => {
    const { rows } = useSprintGroup({ code: 'SPRINT-0002', state: 'active' });
    expect(rows.value.map((t) => t.code)).toEqual(['DEV-0001', 'DEV-0002']);
  });

  it('writes the state as text', () => {
    const text = (state) => useSprintGroup({ code: 'S', state }).stateText.value;
    expect([text('active'), text('planned'), text('closed'), text('odd')]).toEqual([
      'Active',
      'Planned',
      'Closed',
      'Planned',
    ]);
  });

  it('shows the dates as a range, or says there are none', () => {
    const dated = useSprintGroup({ code: 'S', state: 'planned', start: '2026-11-02', end: '2026-11-15' });
    expect(dated.dates.value).toMatch(/^\w+ \d+ to \w+ \d+$/);
    expect(useSprintGroup({ code: 'S', state: 'planned' }).dates.value).toBe('No dates');
  });

  it('counts days only for the active sprint', () => {
    const today = todayISO();
    const active = useSprintGroup({ code: 'S', state: 'active', start: today, end: today });
    expect(active.days.value.text).toBe('Ends today');
    const planned = useSprintGroup({ code: 'S', state: 'planned', start: today, end: today });
    expect(planned.days.value).toEqual({ text: '', short: '', late: false, pace: null });
  });

  describe('with the browser a day behind the server', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 10, 2, 9, 0));
    });
    afterEach(() => vi.useRealTimers());

    it("counts the active sprint's days from the server's today", () => {
      useMeta().meta.value = { columns: [], today: '2026-11-03' };
      const { days } = useSprintGroup({ code: 'S', state: 'active', start: '2026-11-03', end: '2026-11-16' });
      expect(days.value.text).toBe('13 days left');
    });
  });
});
