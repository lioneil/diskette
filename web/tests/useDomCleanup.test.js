// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, ref } from 'vue';

vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ code: ref('') }) }));

import { useBoardScroll } from '@/composables/useBoardScroll.js';
import { useCaretTo } from '@/composables/useCaretTo.js';

let app;

// Mounts a one-component app whose root element is bound to a ref, and hands the element and the app back.
const mount = (use) => {
  const el = ref(null);
  app = createApp({
    setup() {
      use(el);
      return () => h('div', { ref: el });
    },
  });
  app.mount(document.createElement('div'));
  return { el: el.value };
};

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useBoardScroll', () => {
  it('stops gliding on the wheel after the component unmounts', () => {
    const add = vi.spyOn(globalThis.HTMLElement.prototype, 'addEventListener');
    const remove = vi.spyOn(globalThis.HTMLElement.prototype, 'removeEventListener');
    const { el } = mount((board) => useBoardScroll(board));
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: 10, cancelable: true }));
    const added = add.mock.calls.find(([type]) => type === 'wheel')[1];
    app.unmount();
    expect(remove).toHaveBeenCalledWith('wheel', added);
  });

  it('cancels a pending frame on unmount', () => {
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn(() => 42),
    );
    const cancel = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const { el } = mount((board) => useBoardScroll(board));
    Object.defineProperty(el, 'scrollWidth', { value: 1000 });
    Object.defineProperty(el, 'clientWidth', { value: 100 });
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: 10, cancelable: true }));
    app.unmount();
    expect(cancel).toHaveBeenCalledWith(42);
  });
});

describe('useCaretTo', () => {
  const stubObserver = () => {
    const calls = { observe: vi.fn(), disconnect: vi.fn() };
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = calls.observe;
        disconnect = calls.disconnect;
      },
    );
    return calls;
  };

  it('disconnects its ResizeObserver on unmount', () => {
    const calls = stubObserver();
    mount((el) => useCaretTo(el, 'anchor'));
    expect(calls.observe).toHaveBeenCalledTimes(1);
    app.unmount();
    expect(calls.disconnect).toHaveBeenCalledTimes(1);
  });

  it('observes nothing without a target id', () => {
    const calls = stubObserver();
    mount((el) => useCaretTo(el, ''));
    app.unmount();
    expect(calls.observe).not.toHaveBeenCalled();
    expect(calls.disconnect).not.toHaveBeenCalled();
  });
});
