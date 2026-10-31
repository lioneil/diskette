import { afterEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useSprintDetails } from '@/composables/useSprintDetails.js';
import { useSprintFilter } from '@/composables/useSprintFilter.js';

const sprint = { code: 'SPRINT-0001', name: 'Board editing', start: '2026-10-29', end: '2026-11-11' };
const short = (y, m, d) => new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

describe('useSprintDetails', () => {
  it('reads the dates as local calendar days', () => {
    const { range } = useSprintDetails({ ...sprint, done_points: 0, scope_points: 0 });
    expect(range.value).toBe(`${short(2026, 10, 29)} to ${short(2026, 11, 11)}`);
  });

  it('has no range without both dates', () => {
    const { range } = useSprintDetails({ code: 'S', name: 'S', start: '2026-10-29', done_points: 0, scope_points: 0 });
    expect(range.value).toBe('');
  });

  it('gives the done share of the scope, and none for an empty scope', () => {
    expect(useSprintDetails({ ...sprint, done_points: 23, scope_points: 30 }).done.value).toBeCloseTo(76.67, 1);
    expect(useSprintDetails({ ...sprint, done_points: 0, scope_points: 0 }).done.value).toBe(0);
  });
});

describe('useSprintFilter', () => {
  afterEach(() => {
    useBoardView().filters.sprint = [];
  });

  it('switches the board between the sprint and every ticket, and says which', async () => {
    const { filters } = useBoardView();
    const { message } = useAnnounce();
    const { filtering, toggleFilter } = useSprintFilter(sprint);
    filters.sprint = [];
    expect(filtering.value).toBe(false);

    toggleFilter();
    await nextTick();
    expect(filters.sprint).toEqual(['SPRINT-0001']);
    expect(filtering.value).toBe(true);
    expect(message.value).toBe('Showing only the tickets in Board editing');

    toggleFilter();
    await nextTick();
    expect(filters.sprint).toEqual([]);
    expect(filtering.value).toBe(false);
    expect(message.value).toBe('Showing every ticket');
  });

  it('is off while the filter holds other sprints too', () => {
    const { filters } = useBoardView();
    const { filtering } = useSprintFilter(sprint);
    filters.sprint = ['SPRINT-0001', 'SPRINT-0002'];
    expect(filtering.value).toBe(false);
  });
});
