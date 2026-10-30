import { describe, expect, it } from 'vitest';
import { useDropPosition } from '@/composables/useDropPosition.js';

const { dropPosition, placeCard } = useDropPosition();

// A lane of five cards in manual order. A filter hides B and D, so the board shows A, C and E.
const lane = ['A', 'B', 'C', 'D', 'E'];

describe('dropPosition', () => {
  it('puts a card from another lane right after the visible card it was dropped after', () => {
    expect(dropPosition(lane, 'X', { after: 'C' })).toBe(3);
  });

  it('keeps the hidden cards in place when a card moves up its own lane', () => {
    // E dropped between A and C is placed before the hidden B: A, E, B, C, D.
    expect(dropPosition(lane, 'E', { after: 'A' })).toBe(1);
  });

  it('leaves the card itself out of the count when it moves down its own lane', () => {
    // A dropped after C: B, C, A, D, E.
    expect(dropPosition(lane, 'A', { after: 'C' })).toBe(2);
  });

  it('puts a card dropped at the top right before the first visible card', () => {
    expect(dropPosition(lane, 'X', { before: 'A' })).toBe(0);
    expect(dropPosition(['h', 'A', 'B'], 'B', { before: 'A' })).toBe(1);
  });

  it('sends a card with no visible neighbor to the bottom', () => {
    expect(dropPosition(lane, 'X')).toBe(5);
    expect(dropPosition(lane, 'C', {})).toBe(4);
  });
});

describe('placeCard', () => {
  const board = [
    { code: 'A', column: 'todo' },
    { code: 'B', column: 'todo' },
    { code: 'C', column: 'todo' },
    { code: 'X', column: 'backlog' },
  ];
  const shown = (tickets) => tickets.map((t) => `${t.code}:${t.column}`);

  it('moves a card into another lane at a position', () => {
    expect(shown(placeCard(board, 'X', 'todo', 1))).toEqual(['A:todo', 'X:todo', 'B:todo', 'C:todo']);
  });

  it('reorders a card inside its lane', () => {
    expect(shown(placeCard(board, 'C', 'todo', 0))).toEqual(['C:todo', 'A:todo', 'B:todo', 'X:backlog']);
  });

  it('puts a card at the bottom of a lane for a position past its end', () => {
    expect(shown(placeCard(board, 'A', 'backlog', 9))).toEqual(['B:todo', 'C:todo', 'X:backlog', 'A:backlog']);
  });

  it('leaves the board it was given as it was', () => {
    placeCard(board, 'X', 'todo', 0);
    expect(shown(board)).toEqual(['A:todo', 'B:todo', 'C:todo', 'X:backlog']);
  });
});
