// @vitest-environment happy-dom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// A zone with daylight saving time, so one of the days below is 23 hours long.
beforeAll(() => vi.stubEnv('TZ', 'America/New_York'));
afterAll(() => vi.unstubAllEnvs());
afterEach(() => vi.useRealTimers());

// The rule with freshly loaded modules, at a moment in the viewer's zone, on a board whose done column resolves.
async function load(...moment) {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(...moment));
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { columns: [{ name: 'todo' }, { name: 'done', resolved: true }] };
  const { useDueDate } = await import('@/composables/useDueDate.js');
  return useDueDate();
}

const ticket = (due, extra) => ({ column: 'todo', due, ...extra });
const said = (dueOf, value) => [dueOf(value).text, dueOf(value).color];

describe('useDueDate', () => {
  it('calls a ticket late only from the day after its date, and only while it is not done', async () => {
    const { dueOf, isOverdue } = await load(2026, 11, 27, 12);
    expect(said(dueOf, ticket('2026-12-26'))).toEqual(['Overdue, Dec 26', 'error']);
    expect(said(dueOf, ticket('2026-12-27'))).toEqual(['Due today', 'warning']);
    expect(said(dueOf, ticket('2026-12-28'))).toEqual(['Due tomorrow', 'warning']);
    expect(said(dueOf, ticket('2026-12-29'))).toEqual(['Dec 29', 'default']);
    expect(isOverdue(ticket('2026-12-27'))).toBe(false);
    for (const done of [{ column: 'done' }, { resolved: '2026-12-26T10:00:00Z' }]) {
      expect(isOverdue(ticket('2026-12-26', done))).toBe(false);
      expect(said(dueOf, ticket('2026-12-27', done))).toEqual(['Dec 27', 'default']);
    }
  });

  it('shows a value that is not a day as it was typed', async () => {
    const { dueOf, isOverdue } = await load(2026, 11, 27, 12);
    for (const value of ['1 Jan', '2026-02-30']) {
      expect(said(dueOf, ticket(value))).toEqual([value, 'default']);
      expect(isOverdue(ticket(value))).toBe(false);
    }
    expect(dueOf(ticket(''))).toBeNull();
  });

  it('counts January 1 as tomorrow on December 31', async () => {
    const { dueOf } = await load(2026, 11, 31, 12);
    expect(said(dueOf, ticket('2027-01-01'))).toEqual(['Due tomorrow', 'warning']);
  });

  it('changes the day at midnight after a day of 23 hours', async () => {
    const { dueOf } = await load(2027, 2, 14);
    expect(said(dueOf, ticket('2027-03-14'))).toEqual(['Due today', 'warning']);
    vi.advanceTimersByTime(23 * 3600 * 1000);
    expect(said(dueOf, ticket('2027-03-14'))).toEqual(['Overdue, Mar 14', 'error']);
  });
});
