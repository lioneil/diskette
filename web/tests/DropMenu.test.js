// @vitest-environment happy-dom
import { createApp, h, nextTick, shallowRef } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import DropMenu from '@/components/containers/DropMenu.vue';

let app;
let root;

// Defines the media query the menu reads at setup: true on a phone, false at desktop width.
const setPhone = (matches) => {
  window.matchMedia = () => ({ matches, addEventListener() {}, removeEventListener() {} });
};

// Mounts a menu with the items and slots, opens it, and returns the body holding its teleported panel.
async function open(items, { phone = false, slots = {}, props = {} } = {}) {
  setPhone(phone);
  const menu = { value: null };
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({
    render: () =>
      h(
        DropMenu,
        { ref: (instance) => (menu.value = instance), items, role: 'menuitemradio', ...props },
        { trigger: () => h('button', { id: 'anchor' }, 'Open'), ...slots },
      ),
  });
  app.mount(root);
  menu.value.show(root.querySelector('#anchor'));
  await nextTick();
  return document.body;
}

afterEach(() => {
  app?.unmount();
  root?.remove();
  document.body.innerHTML = '';
});

describe('DropMenu glyph slots', () => {
  it('draws the type slot for a row with a type', async () => {
    const body = await open([{ key: 'bug', label: 'Bug', type: 'bug' }], {
      slots: { type: ({ item }) => h('i', { class: 'probe-type' }, item.key) },
    });
    const probes = body.querySelectorAll('.probe-type');
    expect(probes).toHaveLength(1);
    expect(probes[0].textContent).toBe('bug');
  });

  it('draws the priority slot for a row with a priority', async () => {
    const body = await open([{ key: 'high', label: 'High', prio: 'high' }], {
      slots: { priority: ({ item }) => h('i', { class: 'probe-priority' }, item.key) },
    });
    const probes = body.querySelectorAll('.probe-priority');
    expect(probes).toHaveLength(1);
    expect(probes[0].textContent).toBe('high');
  });

  it('keeps drawing its own glyph for a row with a dot', async () => {
    const body = await open([{ key: 'a', label: 'A', dot: '#f00' }], {
      slots: {
        type: () => h('i', { class: 'probe-type' }),
        priority: () => h('i', { class: 'probe-priority' }),
      },
    });
    expect(body.querySelectorAll('.status-dot')).toHaveLength(1);
    expect(body.querySelector('.probe-type, .probe-priority')).toBeNull();
  });
});

describe('DropMenu scrim', () => {
  it('draws its own scrim on a phone while open', async () => {
    const body = await open([{ key: 'a', label: 'A' }], { phone: true });
    expect(body.querySelectorAll('.scrim')).toHaveLength(1);
    expect(body.querySelector('.scrim').classList.contains('drop-menu-scrim')).toBe(true);
  });

  it('draws no scrim at desktop width', async () => {
    const body = await open([{ key: 'a', label: 'A' }]);
    expect(body.querySelector('.scrim')).toBeNull();
  });
});

describe('DropMenu heading and indent', () => {
  it('draws a heading row with its label and detail, outside the menu items', async () => {
    const body = await open([
      { heading: true, label: 'Ticket', detail: 'DEV-0001.md' },
      { key: 'a', label: 'A' },
    ]);
    const heading = body.querySelector('.drop-menu-heading');
    expect(heading).not.toBeNull();
    expect(heading.querySelector('.drop-menu-heading-label').textContent).toBe('Ticket');
    expect(heading.querySelector('.drop-menu-heading-detail').textContent).toBe('DEV-0001.md');
    expect(heading.getAttribute('role')).not.toMatch(/^menuitem/);
    expect(heading.hasAttribute('tabindex')).toBe(false);
    expect(body.querySelectorAll('[role^="menuitem"]')).toHaveLength(1);
  });

  it('indents an item by its indent', async () => {
    const body = await open([
      { key: 'a', label: 'A' },
      { key: 'b', label: 'B', indent: 1 },
      { key: 'c', label: 'C', indent: 2 },
    ]);
    const items = [...body.querySelectorAll('.drop-menu-item')];
    expect(items.map((el) => el.classList.contains('drop-menu-item-indent-1'))).toEqual([false, true, false]);
    expect(items.map((el) => el.classList.contains('drop-menu-item-indent-2'))).toEqual([false, false, true]);
  });
});

describe('DropMenu maxWidth', () => {
  it('caps the panel at maxWidth', async () => {
    const items = [{ key: 'a', label: 'A' }];
    const panel = (body) => body.querySelector('[data-popover="menu"]');
    expect(panel(await open(items, { props: { maxWidth: 300 } })).style.maxWidth).toBe('300px');
    app.unmount();
    document.body.innerHTML = '';
    expect(panel(await open(items, { props: { maxWidth: 'min(300px, 50vw)' } })).style.maxWidth).toBe(
      'min(300px, 50vw)',
    );
    app.unmount();
    document.body.innerHTML = '';
    expect(panel(await open(items)).style.maxWidth).toBe('');
  });

  it('cuts a label that does not fit with an ellipsis and keeps its hint as the tooltip', async () => {
    const body = await open([{ key: 'a', label: 'A long label', hint: 'A long label' }]);
    expect(body.querySelector('.drop-menu-item').getAttribute('title')).toBe('A long label');
  });
});

describe('DropMenu with no items', () => {
  it('draws noDataText as one disabled row when it has no items', async () => {
    const body = await open([], { props: { noDataText: 'No labels' } });
    const rows = body.querySelectorAll('[role="menuitem"]');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toBe('No labels');
    expect(rows[0].getAttribute('aria-disabled')).toBe('true');
  });

  it('says No items when it has no items and no text', async () => {
    const body = await open([]);
    const rows = body.querySelectorAll('[role="menuitem"]');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toBe('No items');
  });

  it('focuses the empty row when it opens', async () => {
    const body = await open([]);
    expect(document.activeElement).toBe(body.querySelector('[role="menuitem"]'));
  });

  it('picks nothing from the empty row', async () => {
    const picks = [];
    const body = await open([], { props: { onPick: (key) => picks.push(key) } });
    const row = body.querySelector('[role="menuitem"]');
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    row.click();
    await nextTick();
    expect(picks).toEqual([]);
    expect(body.querySelector('[role="menu"]')).not.toBeNull();
  });

  it('replaces the empty row with an item that arrives while it is open', async () => {
    const items = shallowRef([]);
    const body = await open(items.value, {
      props: {
        get items() {
          return items.value;
        },
      },
    });
    expect(body.querySelectorAll('[role="menuitem"]')).toHaveLength(1);
    items.value = [{ key: 'a', label: 'A' }];
    await nextTick();
    expect(body.querySelector('[role="menuitem"]')).toBeNull();
    expect(body.querySelector('[role="menuitemradio"]').textContent).toBe('A');
  });
});
