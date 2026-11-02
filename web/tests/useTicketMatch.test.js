import { describe, expect, it } from 'vitest';
import { useTicketMatch } from '@/composables/useTicketMatch.js';

const { matchesText } = useTicketMatch();

const ticket = { code: 'PLN-0007', title: 'Cart icon badge' };

describe('matchesText', () => {
  it('matches every ticket for an empty query', () => {
    expect(matchesText(ticket, '')).toBe(true);
  });

  it('matches a part of the title or the code once the query is lowercased', () => {
    expect(matchesText(ticket, 'cart')).toBe(true);
    expect(matchesText(ticket, 'pln-0007')).toBe(true);
  });

  it('does not match text found in neither', () => {
    expect(matchesText(ticket, 'zzz')).toBe(false);
  });

  it('matches by code when the title is missing', () => {
    expect(matchesText({ code: 'PLN-0007' }, '0007')).toBe(true);
  });
});
