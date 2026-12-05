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

// Mounts the toolbar into a fresh root.
function mountToolbar() {
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(BoardToolbar) });
  app.directive('autofocus', autofocus);
  app.mount(root);
}

describe('BoardToolbar search', () => {
  it('writes what is typed in the search header to the board view text', async () => {
    mountToolbar();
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

describe('BoardToolbar filter menus', () => {
  // Mounts the toolbar and opens the filter menu whose button reads text.
  async function openMenu(text) {
    mountToolbar();
    const button = [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
    button.click();
    await nextTick();
    await nextTick();
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('opens the Assignee and Label menus with a named search field', async () => {
    await openMenu('Assignee');
    expect(document.body.querySelector('input[aria-label="Search assignees"]')).not.toBeNull();
    app.unmount();
    root.remove();
    document.body.innerHTML = '';
    await openMenu('Label');
    expect(document.body.querySelector('input[aria-label="Search labels"]')).not.toBeNull();
  });

  it('opens the Type menu with no field', async () => {
    await openMenu('Type');
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();
    expect(document.body.querySelector('input[aria-label^="Search"]')).toBeNull();
  });
});
