import { describe, expect, it } from 'vitest';
import { useSprintDays } from '@/composables/useSprintDays.js';

const { sprintDays, todayISO, addDays, daysBetween } = useSprintDays();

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

describe('addDays', () => {
  it('moves a date across month and year ends', () => {
    expect(addDays('2026-11-02', 13)).toBe('2026-11-15');
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('daysBetween', () => {
  it('counts the days from one date to another', () => {
    expect(daysBetween('2026-11-15', '2026-11-28')).toBe(13);
    expect(daysBetween('2026-11-02', '2026-11-02')).toBe(0);
    expect(daysBetween('2026-11-05', '2026-11-02')).toBe(-3);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });
});
