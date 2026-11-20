// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import BoardToolbar from '@/components/board/BoardToolbar.vue';
import { useBoardView } from '@/composables/useBoardView.js';
import autofocus from '@/directives/autofocus.js';

let app;
let root;

// Reduced motion on, so the search opens at once.
beforeEach(() => {
  window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  globalThis.ResizeObserver = class {
    observe() {}

    disconnect() {}
  };
});

afterEach(() => {
  app?.unmount();
  root?.remove();
  useBoardView().text.value = '';
});

describe('BoardToolbar search', () => {
  it('writes what is typed in the search header to the board view text', async () => {
    root = document.createElement('div');
    document.body.append(root);
    app = createApp({ render: () => h(BoardToolbar) });
    app.directive('autofocus', autofocus);
    app.mount(root);
    root.querySelector('[data-component="SearchHeaderButton"]').click();
    await nextTick();
    await nextTick();
    const input = root.querySelector('input');
    expect(input.getAttribute('aria-label')).toBe('Filter by code or title');
    input.value = 'cache';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(useBoardView().text.value).toBe('cache');
  });
});
