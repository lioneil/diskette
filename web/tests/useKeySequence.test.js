import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useKeySequence } from '@/composables/useKeySequence.js';

describe('a key sequence', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('takes the second key within the window, once', () => {
    const sequence = useKeySequence();
    sequence.start();
    expect(sequence.take()).toBe(true);
    expect(sequence.take()).toBe(false);
  });

  it('is closed with no first key', () => {
    expect(useKeySequence().take()).toBe(false);
  });

  it('closes after 1500 ms, and a second first key opens it again', () => {
    const sequence = useKeySequence();
    sequence.start();
    vi.advanceTimersByTime(1400);
    sequence.start();
    vi.advanceTimersByTime(1400);
    expect(sequence.take()).toBe(true);
    sequence.start();
    vi.advanceTimersByTime(1600);
    expect(sequence.take()).toBe(false);
  });
});
