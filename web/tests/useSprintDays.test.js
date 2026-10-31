import { describe, expect, it } from 'vitest';
import { useSprintDays } from '@/composables/useSprintDays.js';

const { sprintDays, todayISO } = useSprintDays();

const s = { start: '2026-10-29', end: '2026-11-11' };

describe('sprintDays', () => {
  it('counts the days left before and during the sprint', () => {
    expect(sprintDays(s, '2026-10-28')).toEqual({ text: '14 days left', short: '14d', late: false, pace: 0 });
    expect(sprintDays(s, '2026-10-29')).toEqual({ text: '13 days left', short: '13d', late: false, pace: 0 });
    expect(sprintDays(s, '2026-10-31')).toEqual({ text: '11 days left', short: '11d', late: false, pace: 2 / 14 });
    expect(sprintDays(s, '2026-11-10')).toEqual({ text: '1 day left', short: '1d', late: false, pace: 12 / 14 });
  });

  it('says when the sprint ends today', () => {
    expect(sprintDays(s, '2026-11-11')).toEqual({ text: 'Ends today', short: 'today', late: false, pace: 13 / 14 });
  });

  it('counts the days over after the end', () => {
    expect(sprintDays(s, '2026-11-12')).toEqual({ text: '1 day over', short: '1d over', late: true, pace: 1 });
    expect(sprintDays(s, '2026-11-13')).toEqual({ text: '2 days over', short: '2d over', late: true, pace: 1 });
  });

  it('is empty without dates', () => {
    expect(sprintDays({ start: '', end: '' }, '2026-10-31')).toEqual({ text: '', short: '', late: false, pace: null });
  });
});

describe('todayISO', () => {
  it('formats the local calendar date', () => {
    expect(todayISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
