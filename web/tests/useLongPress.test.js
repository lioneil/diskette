// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useLongPress } from '../src/composables/useLongPress.js';

const touch = (over = {}) => ({
  pointerType: 'touch',
  pointerId: 7,
  clientX: 20,
  clientY: 30,
  preventDefault: vi.fn(),
  stopPropagation: vi.fn(),
  ...over,
});

let scope;
let onPress;
let press;

const make = () => {
  onPress = vi.fn();
  scope = effectScope();
  press = scope.run(() => useLongPress(onPress));
};

beforeEach(() => {
  vi.useFakeTimers();
  make();
});

afterEach(() => {
  scope.stop();
  vi.useRealTimers();
});

describe('useLongPress', () => {
  it('fires at 500 ms of a still touch with the point it started at', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith({ x: 20, y: 30 });
  });

  it('does not fire at 499 ms', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(499);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('fires after a 6 by 8 px move and not after a 7 by 8 px move', () => {
    press.onPointerdown(touch());
    press.onPointermove(touch({ clientX: 26, clientY: 38 }));
    vi.advanceTimersByTime(500);
    expect(onPress).toHaveBeenCalledTimes(1);

    onPress.mockClear();
    press.onPointerdown(touch());
    press.onPointermove(touch({ clientX: 27, clientY: 38 }));
    vi.advanceTimersByTime(500);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('never fires for a mouse or a pen', () => {
    press.onPointerdown(touch({ pointerType: 'mouse' }));
    press.onPointerdown(touch({ pointerType: 'pen' }));
    vi.advanceTimersByTime(1000);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('a pointerup or a pointercancel before 500 ms clears the press, and a second press fires 500 ms after its own start', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(300);
    press.onPointerup(touch());
    vi.advanceTimersByTime(100);
    press.onPointerdown(touch());
    vi.advanceTimersByTime(499);
    expect(onPress).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onPress).toHaveBeenCalledTimes(1);

    onPress.mockClear();
    press.onPointerdown(touch());
    vi.advanceTimersByTime(300);
    press.onPointercancel(touch());
    vi.advanceTimersByTime(1000);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('a second pointer down clears the press', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(200);
    press.onPointerdown(touch({ pointerId: 8 }));
    vi.advanceTimersByTime(1000);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('ends the press on the document with the press pointerId, then touchend, before calling onPress', () => {
    const seen = [];
    const record = (e) => seen.push(e.type === 'pointerup' ? `pointerup:${e.pointerId}` : e.type);
    document.addEventListener('pointerup', record);
    document.addEventListener('touchend', record);
    onPress.mockImplementation(() => seen.push('press'));
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    document.removeEventListener('pointerup', record);
    document.removeEventListener('touchend', record);
    expect(seen).toEqual(['pointerup:7', 'touchend', 'press']);
  });

  it('does not fire again on the real pointerup that follows', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    press.onPointerup(touch());
    vi.advanceTimersByTime(1000);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('swallows the click that follows a fired press once', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    const first = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onClickCapture(first);
    expect(first.preventDefault).toHaveBeenCalledTimes(1);
    expect(first.stopPropagation).toHaveBeenCalledTimes(1);
    const next = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onClickCapture(next);
    expect(next.preventDefault).not.toHaveBeenCalled();
    expect(next.stopPropagation).not.toHaveBeenCalled();
  });

  it('swallows the contextmenu that follows a fired press', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    const e = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onContextmenuCapture(e);
    press.onContextmenuCapture(e);
    expect(e.preventDefault).toHaveBeenCalledTimes(2);
    const click = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onClickCapture(click);
    const later = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onContextmenuCapture(later);
    expect(later.preventDefault).not.toHaveBeenCalled();
  });

  it('lets a click and a contextmenu pass when no press fired', () => {
    const e = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onClickCapture(e);
    press.onContextmenuCapture(e);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it('a new pointerdown clears a swallow left from an earlier press', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    press.onPointerdown(touch());
    const e = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onClickCapture(e);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it('a fired press with no click after it passes a later click untouched 400 ms after its pointer lifts', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    press.onPointerup(touch());
    vi.advanceTimersByTime(400);
    const e = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onClickCapture(e);
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(e.stopPropagation).not.toHaveBeenCalled();
  });

  it('still swallows the click that follows the lift of a fired press within 400 ms', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    press.onPointerup(touch());
    vi.advanceTimersByTime(5);
    const e = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onClickCapture(e);
    expect(e.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('default-prevents the real touchend of a fired press once, and no other touchend', () => {
    const idle = { preventDefault: vi.fn() };
    press.onTouchend(idle);
    expect(idle.preventDefault).not.toHaveBeenCalled();

    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    press.onPointerup(touch());
    const real = { preventDefault: vi.fn() };
    press.onTouchend(real);
    expect(real.preventDefault).toHaveBeenCalledTimes(1);
    const next = { preventDefault: vi.fn() };
    press.onTouchend(next);
    expect(next.preventDefault).not.toHaveBeenCalled();
  });

  it('a touchend after a press that was cancelled before firing is not prevented', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(300);
    press.onPointerup(touch());
    const e = { preventDefault: vi.fn() };
    press.onTouchend(e);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it('stops swallowing when the scope stops', () => {
    press.onPointerdown(touch());
    vi.advanceTimersByTime(500);
    scope.stop();
    const e = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    press.onClickCapture(e);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it('clears its timer when the scope stops', () => {
    press.onPointerdown(touch());
    scope.stop();
    vi.advanceTimersByTime(1000);
    expect(onPress).not.toHaveBeenCalled();
  });
});
