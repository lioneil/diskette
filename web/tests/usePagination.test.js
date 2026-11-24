// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { usePagination } from '@/composables/usePagination.js';

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

// Returns the slots for a page of a page count.
const slotsFor = (modelValue, length) => usePagination({ modelValue, length }).slots.value;

describe('the page slots', () => {
  it('lists every page up to seven', () => {
    expect(slotsFor(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(slotsFor(4, 3)).toEqual([1, 2, 3]);
  });

  it('windows eight pages and more', () => {
    expect(slotsFor(1, 8)).toEqual([1, 2, 3, 4, 5, 'end', 8]);
  });

  it('keeps the window at the start through page 4', () => {
    expect(slotsFor(4, 10)).toEqual([1, 2, 3, 4, 5, 'end', 10]);
  });

  it('centres the window on a middle page', () => {
    expect(slotsFor(5, 10)).toEqual([1, 'start', 4, 5, 6, 'end', 10]);
  });

  it('keeps the window at the end from length minus 3', () => {
    expect(slotsFor(7, 10)).toEqual([1, 'start', 6, 7, 8, 9, 10]);
    expect(slotsFor(6, 10)).toEqual([1, 'start', 5, 6, 7, 'end', 10]);
  });
});
