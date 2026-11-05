// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import { useAutoGrow } from '@/composables/useAutoGrow.js';

let app;
const calls = { observe: vi.fn(), disconnect: vi.fn() };
let resize;

// Mounts a textarea whose scrollHeight is 60, and hands the textarea and the value ref back.
const mount = (initial) => {
  const enabled = ref(initial);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        resize = callback;
      }
      observe = calls.observe;
      disconnect = calls.disconnect;
    },
  );
  const el = ref(null);
  const value = ref('a');
  app = createApp({
    setup() {
      useAutoGrow(
        el,
        () => value.value,
        () => enabled.value,
      );
      return () => h('textarea', { ref: el });
    },
  });
  app.mount(document.createElement('div'));
  Object.defineProperty(el.value, 'scrollHeight', { value: 60, configurable: true });
  return { el: el.value, value, enabled };
};

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callback();
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
});

afterEach(() => {
  app?.unmount();
  vi.clearAllMocks();
});

describe('useAutoGrow', () => {
  it('fits the height to the content when the value changes', async () => {
    const { el, value } = mount(true);
    value.value = 'a much longer text';
    await nextTick();
    await nextTick();
    expect(el.style.height).toBe('60px');
  });

  it('leaves the height alone when disabled', async () => {
    const { el, value } = mount(false);
    value.value = 'b';
    await nextTick();
    await nextTick();
    expect(el.style.height).toBe('');
    expect(calls.observe).not.toHaveBeenCalled();
  });

  it('observes the width and disconnects on unmount', () => {
    mount(true);
    expect(calls.observe).toHaveBeenCalledTimes(1);
    app.unmount();
    expect(calls.disconnect).toHaveBeenCalledTimes(1);
  });

  it('refits when the width changes and ignores a resize of the same width', () => {
    const { el } = mount(true);
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    resize();
    expect(el.style.height).toBe('60px');
    el.style.height = '';
    resize();
    expect(el.style.height).toBe('');
    Object.defineProperty(el, 'clientWidth', { value: 200, configurable: true });
    resize();
    expect(el.style.height).toBe('60px');
  });

  it('holds the parent height while measuring and then releases it', () => {
    const { el } = mount(true);
    const parent = el.parentElement;
    const seen = [];
    Object.defineProperty(el, 'scrollHeight', {
      get: () => {
        seen.push(parent.style.minHeight);
        return 60;
      },
      configurable: true,
    });
    el.style.height = '';
    Object.defineProperty(el, 'clientWidth', { value: 50, configurable: true });
    resize();
    expect(seen[0]).not.toBe('');
    expect(parent.style.minHeight).toBe('');
  });

  it('starts and stops following the content when turned on and off', async () => {
    const { el, enabled } = mount(false);
    enabled.value = true;
    await nextTick();
    expect(calls.observe).toHaveBeenCalledTimes(1);
    expect(el.style.height).toBe('60px');
    enabled.value = false;
    await nextTick();
    expect(calls.disconnect).toHaveBeenCalledTimes(1);
    expect(el.style.height).toBe('');
  });
});
