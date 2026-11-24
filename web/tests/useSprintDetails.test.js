import { describe, expect, it } from 'vitest';
import { useSprintDetails } from '@/composables/useSprintDetails.js';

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
