import { effectScope } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useKeySequence } from '@/composables/useKeySequence.js';

describe('a key sequence', () => {
  let scope;
  const make = () => scope.run(() => useKeySequence());

  beforeEach(() => {
    vi.useFakeTimers();
    scope = effectScope();
  });
  afterEach(() => {
    scope.stop();
    vi.useRealTimers();
  });

  it('takes the second key within the window, once', () => {
    const sequence = make();
    sequence.start();
    expect(sequence.take()).toBe(true);
    expect(sequence.take()).toBe(false);
  });

  it('is closed with no first key', () => {
    expect(make().take()).toBe(false);
  });

  it('closes after 1500 ms, and a second first key opens it again', () => {
    const sequence = make();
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
