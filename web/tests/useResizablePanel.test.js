// @vitest-environment happy-dom
import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useResizablePanel } from '@/composables/useResizablePanel.js';

const KEY = 'diskette.test.width';
const OPTIONS = { storageKey: KEY, min: 360, initial: 480, gap: 160 };

let scopes = [];

// Runs the composable inside a scope, as a component's setup would, and keeps the scope to stop it afterwards.
const make = (options = {}) => {
  const scope = effectScope();
  scopes.push(scope);
  return scope.run(() => useResizablePanel({ ...OPTIONS, ...options }));
};

// A pointer event as the handle's listeners receive it.
const pointer = (clientX, button = 0) => ({
  button,
  clientX,
  pointerId: 1,
  preventDefault() {},
  currentTarget: { setPointerCapture() {} },
});

// A key event as the handle's keydown listener receives it.
const key = (name, shiftKey = false) => ({ key: name, shiftKey, preventDefault: vi.fn() });

describe('the resizable panel', () => {
  beforeEach(() => {
    localStorage.clear();
    window.innerWidth = 1440;
  });

  afterEach(() => {
    scopes.forEach((scope) => scope.stop());
    scopes = [];
    vi.restoreAllMocks();
  });

  it('restores a stored width', () => {
    localStorage.setItem(KEY, '600');
    expect(make().width.value).toBe(600);
  });

  it('starts at the initial width with nothing stored', () => {
    expect(make().width.value).toBe(480);
  });

  it('falls back to the initial width when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const panel = make();
    expect(panel.width.value).toBe(480);
    expect(() => panel.setWidth(500, true)).not.toThrow();
    expect(panel.width.value).toBe(500);
  });

  it('clamps to the window minus the gap and the reserve', () => {
    const reserve = ref(100);
    const panel = make({ reserve });
    panel.setWidth(5000, false);
    expect(panel.width.value).toBe(1440 - 160 - 100);
    expect(panel.max.value).toBe(1180);
    reserve.value = 300;
    expect(panel.width.value).toBe(980);
  });

  it('never goes under the minimum', () => {
    const panel = make();
    panel.setWidth(10, false);
    expect(panel.width.value).toBe(360);
  });

  it('steps 24 with the arrows, 96 with Shift, and saves each step', () => {
    const panel = make();
    panel.onResizeKey(key('ArrowLeft'));
    expect(panel.width.value).toBe(504);
    expect(localStorage.getItem(KEY)).toBe('504');
    panel.onResizeKey(key('ArrowRight'));
    expect(panel.width.value).toBe(480);
    panel.onResizeKey(key('ArrowLeft', true));
    expect(panel.width.value).toBe(576);
    panel.onResizeKey(key('ArrowRight', true));
    expect(panel.width.value).toBe(480);
    expect(localStorage.getItem(KEY)).toBe('480');
  });

  it('jumps to the minimum with Home and the maximum with End', () => {
    const panel = make();
    panel.onResizeKey(key('Home'));
    expect(panel.width.value).toBe(360);
    panel.onResizeKey(key('End'));
    expect(panel.width.value).toBe(1280);
    expect(localStorage.getItem(KEY)).toBe('1280');
  });

  it('leaves other keys alone', () => {
    const panel = make();
    const event = key('a');
    panel.onResizeKey(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(panel.width.value).toBe(480);
  });

  it('sets the width to the start width minus the drag distance and saves on pointer up', () => {
    const panel = make();
    panel.onDown(pointer(1000));
    expect(panel.dragging.value).toBe(true);
    panel.onMove(pointer(940));
    expect(panel.width.value).toBe(540);
    expect(localStorage.getItem(KEY)).toBeNull();
    panel.onUp();
    expect(panel.dragging.value).toBe(false);
    expect(localStorage.getItem(KEY)).toBe('540');
  });

  it('ignores a drag that does not start with the primary button', () => {
    const panel = make();
    panel.onDown(pointer(1000, 2));
    expect(panel.dragging.value).toBe(false);
  });

  it('follows the window when it narrows', () => {
    const panel = make({ initial: 1000 });
    expect(panel.width.value).toBe(1000);
    window.innerWidth = 800;
    window.dispatchEvent(new Event('resize'));
    expect(panel.width.value).toBe(640);
  });

  it('gives a margin a maximum that follows the drawer wanted width', () => {
    const drawer = make({ initial: 480 });
    const margin = make({
      storageKey: 'diskette.test.margin',
      min: 0,
      initial: 0,
      reserve: () => drawer.wanted.value,
    });
    expect(margin.max.value).toBe(1440 - 160 - 480);
    drawer.onResizeKey(key('ArrowLeft', true));
    expect(margin.max.value).toBe(1440 - 160 - 576);
    margin.onResizeKey(key('End'));
    expect(margin.width.value).toBe(704);
  });

  it('resets with the initial value', () => {
    const panel = make();
    panel.setWidth(700, true);
    panel.setWidth(panel.initial, true);
    expect(panel.width.value).toBe(480);
    expect(localStorage.getItem(KEY)).toBe('480');
  });

  it('stops listening to the window and clears the body class when its scope ends', () => {
    const scope = effectScope();
    const panel = scope.run(() => useResizablePanel(OPTIONS));
    panel.onDown(pointer(1000));
    expect(document.body.classList.contains('dk-resizing')).toBe(true);
    scope.stop();
    expect(document.body.classList.contains('dk-resizing')).toBe(false);
    window.innerWidth = 700;
    window.dispatchEvent(new Event('resize'));
    expect(panel.width.value).toBe(480);
  });
});
