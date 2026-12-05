import { describe, expect, it } from 'vitest';
import { useTicketView } from '@/composables/useTicketView.js';

const { matchesFilters, NONE } = useTicketView();

describe('matchesFilters epic', () => {
  it('passes a ticket whose parent is chosen', () => {
    expect(matchesFilters({ parent: 'E-1' }, { epic: ['E-1'] })).toBe(true);
    expect(matchesFilters({ parent: 'E-1' }, { epic: ['E-2'] })).toBe(false);
  });

  it('passes a non-epic ticket with no parent when No epic is chosen', () => {
    expect(matchesFilters({ type: 'task' }, { epic: [NONE] })).toBe(true);
    expect(matchesFilters({ type: 'task', parent: 'E-1' }, { epic: [NONE] })).toBe(false);
  });

  it('does not pass an epic ticket for No epic', () => {
    expect(matchesFilters({ type: 'epic' }, { epic: [NONE] })).toBe(false);
  });

  it('passes both groups when No epic and an epic are chosen', () => {
    const chosen = { epic: [NONE, 'E-1'] };
    expect(matchesFilters({ type: 'task' }, chosen)).toBe(true);
    expect(matchesFilters({ type: 'task', parent: 'E-1' }, chosen)).toBe(true);
    expect(matchesFilters({ type: 'task', parent: 'E-2' }, chosen)).toBe(false);
  });

  it('filters nothing with no epic chosen', () => {
    expect(matchesFilters({}, { epic: [] })).toBe(true);
    expect(matchesFilters({ parent: 'E-1' }, { epic: [] })).toBe(true);
  });
});
