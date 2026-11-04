import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';

const pulse = ref(0);
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => ({ pulse }) }));

import { useCopyFeedback } from '@/composables/useCopyFeedback.js';
import { useDebounce } from '@/composables/useDebounce.js';
import { useKeySequence } from '@/composables/useKeySequence.js';
import { useLivePulse } from '@/composables/useLivePulse.js';
import { useRetryButton } from '@/composables/useRetryButton.js';

let scope;

beforeEach(() => {
  vi.useFakeTimers();
  scope = effectScope();
});

afterEach(() => {
  scope.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('timers that end with their scope', () => {
  it('useCopyFeedback does not reset isCopied after the scope stops', async () => {
    const { isCopied, onClick } = scope.run(() => useCopyFeedback(() => Promise.resolve(true)));
    await onClick();
    expect(isCopied.value).toBe(true);
    const clear = vi.spyOn(globalThis, 'clearTimeout');
    scope.stop();
    expect(clear).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(1200);
    expect(isCopied.value).toBe(true);
  });

  it('useRetryButton clears its working timer when the scope stops', () => {
    const { retry } = scope.run(() => useRetryButton(() => {}));
    retry();
    expect(vi.getTimerCount()).toBe(1);
    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('useKeySequence clears its window when the scope stops', () => {
    const { start } = scope.run(() => useKeySequence());
    start();
    expect(vi.getTimerCount()).toBe(1);
    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('useLivePulse clears its ring timer when the scope stops', async () => {
    const { isRinging } = scope.run(() => useLivePulse());
    pulse.value += 1;
    await nextTick();
    expect(isRinging.value).toBe(true);
    expect(vi.getTimerCount()).toBe(1);
    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('useDebounce', () => {
  it('runs the function after the delay inside a scope', () => {
    const fn = vi.fn();
    const call = scope.run(() => useDebounce(fn, 10));
    call('a');
    call('b');
    vi.advanceTimersByTime(10);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('b');
  });

  it('clears a pending call when its scope stops', () => {
    const fn = vi.fn();
    const call = scope.run(() => useDebounce(fn, 10));
    call();
    scope.stop();
    vi.advanceTimersByTime(10);
    expect(fn).not.toHaveBeenCalled();
  });

  it('works with no active scope and does not warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fn = vi.fn();
    const call = useDebounce(fn, 10);
    call();
    vi.advanceTimersByTime(10);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('onScopeDispose'));
  });
});
