// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import BoardToolbar from '@/components/board/BoardToolbar.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMeta } from '@/composables/useMeta.js';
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

describe('BoardToolbar Epic menu', () => {
  const ticket = (code, extra = {}) => ({ code, title: `Ticket ${code}`, column: 'todo', type: 'task', ...extra });
  const tickets = [
    ticket('E-1', { type: 'epic', title: 'Checkout' }),
    ticket('E-2', { type: 'epic', title: 'Onboarding' }),
    ticket('A-1', { parent: 'E-1' }),
    ticket('A-2', { parent: 'E-1' }),
    ticket('A-3', { parent: 'E-2' }),
    ticket('A-4'),
  ];

  beforeEach(() => {
    useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done', resolved: true }] };
    useBoard().tickets.value = tickets;
  });

  afterEach(() => {
    document.body.innerHTML = '';
    const { filters } = useBoardView();
    for (const key of Object.keys(filters)) filters[key] = [];
    useBoard().tickets.value = [];
  });

  const buttons = () => [...root.querySelectorAll('.board-toolbar-filters button, .board-toolbar-clear')];
  const names = () => buttons().map((b) => b.textContent.trim().replace(/\s+/g, ' '));
  const count = () => root.querySelector('.board-toolbar-count').textContent.trim();
  const settle = async () => {
    await nextTick();
    await nextTick();
  };
  // Opens the Epic menu and returns the row whose text holds the label.
  async function openEpic() {
    buttons()
      .find((b) => b.textContent.trim() === 'Epic')
      .click();
    await settle();
  }
  const row = (label) =>
    [...document.body.querySelectorAll('[role="menuitemcheckbox"]')].find((r) => r.textContent.includes(label));

  it('draws the Epic menu after Label and before Clear', async () => {
    mountToolbar();
    expect(names()).toEqual(['Type', 'Priority', 'Assignee', 'Label', 'Epic']);
    useBoardView().filters.epic = ['E-1'];
    await nextTick();
    expect(names()).toEqual(['Type', 'Priority', 'Assignee', 'Label', 'Epic 1', 'Clear']);
  });

  it('lists the epics while the board hides epic cards, and a pick narrows the board', async () => {
    mountToolbar();
    expect(count()).toBe('4 tickets');
    await openEpic();
    expect([...document.body.querySelectorAll('[role="menuitemcheckbox"]')].map((r) => r.textContent.trim())).toEqual([
      'Select all',
      'No epic',
      'E-1 Checkout',
      'E-2 Onboarding',
    ]);
    row('E-1').click();
    await nextTick();
    expect(count()).toBe('2 of 4 tickets');
  });

  it('narrows the board to the tickets of every listed epic after Select all, leaving out a ticket with no epic', async () => {
    mountToolbar();
    await openEpic();
    row('Select all').click();
    await nextTick();
    expect(count()).toBe('3 of 4 tickets');
    row('No epic').click();
    await nextTick();
    expect(count()).toBe('4 of 4 tickets');
  });
});
