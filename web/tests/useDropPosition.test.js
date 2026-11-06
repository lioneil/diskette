import { describe, expect, it } from 'vitest';
import { useDropPosition } from '@/composables/useDropPosition.js';

const { dropPosition } = useDropPosition();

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
