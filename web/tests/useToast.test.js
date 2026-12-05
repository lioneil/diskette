import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToast } from '@/composables/useToast.js';

const { toasts, toast, pause, resume, dismiss, perform } = useToast();
const ids = () => toasts.value.map((t) => t.id);

beforeEach(() => {
  vi.useFakeTimers();
  toasts.value = [];
});
afterEach(() => {
  vi.runAllTimers();
  vi.useRealTimers();
});

describe('a toast', () => {
  it('behaves as before with two arguments and leaves after 2.6 seconds', () => {
    toast('Saved', 'info');
    expect(toasts.value[0]).toMatchObject({ message: 'Saved', kind: 'info', leaving: false, action: null });
    vi.advanceTimersByTime(2599);
    expect(toasts.value[0].leaving).toBe(false);
    vi.advanceTimersByTime(1);
    expect(toasts.value[0].leaving).toBe(true);
    vi.advanceTimersByTime(250);
    expect(toasts.value).toEqual([]);
  });

  it('stays 8 seconds when it has an action', () => {
    toast('Moved', 'success', { action: { label: 'Undo', run: () => {} } });
    vi.advanceTimersByTime(7999);
    expect(toasts.value[0].leaving).toBe(false);
    vi.advanceTimersByTime(1);
    expect(toasts.value[0].leaving).toBe(true);
  });

  it('stays 8 seconds when it is long, with no action', () => {
    toast('Check this', 'warning', { long: true });
    vi.advanceTimersByTime(2600);
    expect(toasts.value[0].leaving).toBe(false);
    vi.advanceTimersByTime(5399);
    expect(toasts.value[0].leaving).toBe(false);
    vi.advanceTimersByTime(1);
    expect(toasts.value[0].leaving).toBe(true);
    vi.advanceTimersByTime(250);
    expect(toasts.value).toEqual([]);
  });

  it('waits while the pointer or focus holds it and starts again when both have ended', () => {
    toast('Moved', 'success', { action: { label: 'Undo', run: () => {} } });
    const [id] = ids();
    pause(id, 'pointer');
    pause(id, 'focus');
    vi.advanceTimersByTime(20000);
    expect(toasts.value[0].leaving).toBe(false);
    resume(id, 'pointer');
    vi.advanceTimersByTime(20000);
    expect(toasts.value[0].leaving).toBe(false);
    resume(id, 'focus');
    vi.advanceTimersByTime(7999);
    expect(toasts.value[0].leaving).toBe(false);
    vi.advanceTimersByTime(1);
    expect(toasts.value[0].leaving).toBe(true);
  });

  it('runs its action and dismisses the toast', () => {
    const run = vi.fn();
    toast('Moved', 'success', { action: { label: 'Undo', run } });
    perform(ids()[0]);
    expect(run).toHaveBeenCalledTimes(1);
    expect(toasts.value[0].leaving).toBe(true);
    vi.advanceTimersByTime(250);
    expect(toasts.value).toEqual([]);
  });

  it('can be dismissed at once and leaves the others', () => {
    toast('One');
    toast('Two');
    dismiss(ids()[0]);
    vi.advanceTimersByTime(250);
    expect(toasts.value.map((t) => t.message)).toEqual(['Two']);
  });
});
