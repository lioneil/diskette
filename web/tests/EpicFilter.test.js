// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ticket = (code, extra = {}) => ({ code, title: code, column: 'todo', ...extra });
const E1 = ticket('E-1', { type: 'epic', title: 'Title one', column: 'done', rank: 1024 });
const E2 = ticket('E-2', { type: 'epic', title: 'Title two', rank: 2048 });

let app;
let root;
let model;
let none;

// Mounts the menu over a fresh copy of the modules, with the given tickets on the board.
async function mount(tickets, props = {}) {
  vi.resetModules();
  localStorage.clear();
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useTicketView } = await import('@/composables/useTicketView.js');
  useMeta().meta.value = {
    dir: '/w',
    columns: [{ name: 'todo' }, { name: 'in-progress' }, { name: 'done', resolved: true }],
  };
  useBoard().tickets.value = tickets;
  none = useTicketView().NONE;
  const EpicFilter = (await import('@/components/epics/EpicFilter.vue')).default;
  model = ref(props.chosen ?? []);
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({
    render: () =>
      h(EpicFilter, {
        modelValue: model.value,
        'onUpdate:modelValue': (v) => (model.value = v),
        disabled: props.disabled,
      }),
  });
  app.mount(root);
  await nextTick();
}

const settle = async () => {
  await nextTick();
  await nextTick();
};
const openMenu = async () => {
  root.querySelector('button').click();
  await settle();
};
const rows = () => [...document.body.querySelectorAll('[role="menuitemcheckbox"]')];
const texts = () => rows().map((r) => r.textContent.trim());
const rowNamed = (text) => rows().find((r) => r.textContent.includes(text));
const type = async (value) => {
  const input = document.body.querySelector('input[aria-label="Search epics"]');
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await nextTick();
};

beforeEach(() => {
  globalThis.ResizeObserver = class {
    observe() {}

    disconnect() {}
  };
});

afterEach(() => {
  app?.unmount();
  root?.remove();
  document.body.innerHTML = '';
});

describe('EpicFilter', () => {
  it('draws Epic on its button, with the count of the chosen epics', async () => {
    await mount([E1, E2], { chosen: ['E-1', 'E-2'] });
    const button = root.querySelector('button');
    expect(button.textContent).toContain('Epic');
    expect(button.querySelector('.badge').textContent).toBe('2');
    app.unmount();
    root.remove();
    await mount([E1, E2]);
    expect(root.querySelector('button .badge')).toBeNull();
  });

  it('lists Select all, No epic, then the epics, each row starting with a checkbox', async () => {
    await mount([E1, E2]);
    await openMenu();
    expect(texts()).toEqual(['Select all', 'No epic', 'E-2 Title two', 'E-1 Title one']);
    const panel = document.body.querySelector('[role="menu"]');
    const order = [...panel.querySelectorAll('[role="menuitemcheckbox"], [role="separator"]')];
    expect(order.map((el) => el.getAttribute('role'))).toEqual([
      'menuitemcheckbox',
      'menuitemcheckbox',
      'separator',
      'menuitemcheckbox',
      'menuitemcheckbox',
    ]);
    for (const row of rows()) {
      const first = row.querySelector('.drop-menu-row-content').firstElementChild;
      expect(first.querySelector('input[type="checkbox"]')).not.toBeNull();
      expect(row.querySelector('svg.icon-check, .drop-menu-row-tick')).toBeNull();
    }
    expect(rowNamed('E-2').querySelector('.type-glyph-epic')).not.toBeNull();
    expect(rowNamed('E-2').querySelector('.type-glyph-disabled')).toBeNull();
    expect(rowNamed('E-1').querySelector('.type-glyph-disabled')).not.toBeNull();
    expect(rowNamed('E-1').querySelector('.type-glyph-epic')).toBeNull();
    expect(rowNamed('No epic').querySelector('[class*="type-glyph"]')).toBeNull();
    expect(rowNamed('Select all').querySelector('[class*="type-glyph"]')).toBeNull();
  });

  it('updates the model when a row is picked', async () => {
    await mount([E1, E2]);
    await openMenu();
    rowNamed('E-2').click();
    await nextTick();
    expect(model.value).toEqual(['E-2']);
    rowNamed('No epic').click();
    await nextTick();
    expect(model.value).toEqual(['E-2', none]);
    rowNamed('E-2').click();
    await nextTick();
    expect(model.value).toEqual([none]);
  });

  it('toggles a chosen code no epic has any more out of the model', async () => {
    await mount([E2], { chosen: ['E-9'] });
    await openMenu();
    expect(texts()).toContain('E-9');
    rowNamed('E-9').click();
    await nextTick();
    expect(model.value).toEqual([]);
  });

  it('shows a search field named Search epics', async () => {
    await mount([E1, E2]);
    await openMenu();
    const input = document.body.querySelector('input[aria-label="Search epics"]');
    expect(input).not.toBeNull();
    expect(input.getAttribute('placeholder')).toBe('Search epics');
    expect(document.activeElement).toBe(input);
  });

  it('narrows the rows by code or title, ignoring case', async () => {
    await mount([E1, E2]);
    await openMenu();
    await type('TWO');
    expect(texts().filter((t) => !t.includes('Select all'))).toEqual(['No epic', 'E-2 Title two']);
    await type('e-1');
    expect(texts().filter((t) => !t.includes('Select all'))).toEqual(['No epic', 'E-1 Title one']);
  });

  it('keeps No epic under a query that matches nothing', async () => {
    await mount([E1, E2]);
    await openMenu();
    await type('zzz');
    expect(texts()).toEqual(['No epic']);
    const empty = document.body.querySelector('.drop-menu-empty');
    expect(empty.textContent).toContain('No matches');
    const order = [
      ...document.body.querySelectorAll('[role="menuitemcheckbox"], [role="separator"], .drop-menu-empty'),
    ];
    expect(order.map((el) => (el.matches('.drop-menu-empty') ? 'empty' : el.getAttribute('role')))).toEqual([
      'menuitemcheckbox',
      'separator',
      'empty',
    ]);
  });

  it('picks nothing when Enter is pressed in the empty field', async () => {
    await mount([E1, E2]);
    await openMenu();
    const input = document.body.querySelector('input[aria-label="Search epics"]');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await settle();
    expect(model.value).toEqual([]);
    await type('two');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await settle();
    expect(model.value).toEqual(['E-2']);
  });

  it('disables the button and opens no menu when disabled', async () => {
    await mount([E1, E2], { disabled: true });
    const button = root.querySelector('button');
    expect(button.disabled).toBe(true);
    button.click();
    await settle();
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
  });

  it('shows the dimmed No epics row alone when there is no epic', async () => {
    await mount([ticket('A-1', { type: 'task' })]);
    await openMenu();
    const all = [...document.body.querySelectorAll('[role^="menuitem"]')];
    expect(all).toHaveLength(1);
    expect(all[0].textContent).toContain('No epics');
    expect(all[0].getAttribute('aria-disabled')).toBe('true');
    expect(texts()).not.toContain('No epic');
    expect(document.body.textContent).not.toContain('Select all');
  });

  it('lists Select all first and ticks every listed epic, leaving No epic', async () => {
    await mount([E1, E2]);
    await openMenu();
    expect(rows()[0].textContent).toContain('Select all');
    rows()[0].click();
    await nextTick();
    expect([...model.value].sort()).toEqual(['E-1', 'E-2']);
    expect(model.value).not.toContain(none);
    rows()[0].click();
    await nextTick();
    expect(model.value).toEqual([]);
    await type('two');
    rows()[0].click();
    await nextTick();
    expect(model.value).toEqual(['E-2']);
  });
});
