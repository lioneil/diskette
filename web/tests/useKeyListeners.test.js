// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, effectScope, h, ref } from 'vue';

vi.mock('vue-router', () => ({ onBeforeRouteLeave: vi.fn(), onBeforeRouteUpdate: vi.fn() }));

import { useEditGuard } from '@/composables/useEditGuard.js';
import { useEscapeClose } from '@/composables/useEscapeClose.js';
import { useSearchShortcut } from '@/composables/useSearchShortcut.js';

let app;

// Mounts a one-component app that runs the composable in its setup.
const mount = (use) => {
  app = createApp({
    setup() {
      use();
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
};

const press = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
});

describe('useEscapeClose', () => {
  it('calls close on Escape while mounted', () => {
    const close = vi.fn();
    mount(() => useEscapeClose(close));
    press('Escape');
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('stops listening once the component unmounts', () => {
    const close = vi.fn();
    mount(() => useEscapeClose(close));
    press('Escape');
    app.unmount();
    press('Escape');
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('removes the capture listener it added', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    mount(() => useEscapeClose(() => {}));
    const added = add.mock.calls.find(([type]) => type === 'keydown')[1];
    app.unmount();
    expect(remove).toHaveBeenCalledWith('keydown', added, true);
  });
});

describe('useSearchShortcut', () => {
  it('focuses the field on "/" while mounted', () => {
    const input = ref({ focus: vi.fn() });
    mount(() => useSearchShortcut(input));
    press('/');
    expect(input.value.focus).toHaveBeenCalledTimes(1);
  });

  it('ignores "/" after unmount', () => {
    const input = ref({ focus: vi.fn() });
    mount(() => useSearchShortcut(input));
    press('/');
    app.unmount();
    press('/');
    expect(input.value.focus).toHaveBeenCalledTimes(1);
  });
});

describe('useEditGuard', () => {
  it('removes its beforeunload listener when the scope stops', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const scope = effectScope();
    scope.run(() => useEditGuard({ settled: async () => {}, confirmDiscard: () => true }, () => false));
    const added = add.mock.calls.find(([type]) => type === 'beforeunload')[1];
    scope.stop();
    expect(remove).toHaveBeenCalledWith('beforeunload', added);
  });
});
