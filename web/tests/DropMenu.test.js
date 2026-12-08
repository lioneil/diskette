// @vitest-environment happy-dom
import { createApp, h, nextTick, shallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

describe('DropMenu label', () => {
  it('names the main panel with the label', async () => {
    const body = await open([{ key: 'a', label: 'A' }], { props: { ariaLabel: 'Actions for ABC-0001' } });
    expect(body.querySelector('[role="menu"]').getAttribute('aria-label')).toBe('Actions for ABC-0001');
  });

  it('gives the panel no name when the label is empty', async () => {
    const body = await open([{ key: 'a', label: 'A' }]);
    expect(body.querySelector('[role="menu"]').hasAttribute('aria-label')).toBe(false);
  });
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
    const items = [...body.querySelectorAll('.drop-menu-row')];
    expect(items.map((el) => el.classList.contains('drop-menu-row-indent-1'))).toEqual([false, true, false]);
    expect(items.map((el) => el.classList.contains('drop-menu-row-indent-2'))).toEqual([false, false, true]);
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
    expect(body.querySelector('.drop-menu-row').getAttribute('title')).toBe('A long label');
  });
});

describe('DropMenu row title', () => {
  // Gives the row's label element the widths a browser reports, then points at the row.
  const point = (body, scrollWidth, clientWidth) => {
    const row = body.querySelector('.drop-menu-row');
    const text = row.querySelector('.drop-menu-row-label-text');
    Object.defineProperty(text, 'scrollWidth', { value: scrollWidth, configurable: true });
    Object.defineProperty(text, 'clientWidth', { value: clientWidth, configurable: true });
    row.dispatchEvent(new Event('mouseenter'));
    return nextTick().then(() => row);
  };

  it('gives a cut label its full text as the title', async () => {
    const body = await open([{ key: 'a', label: 'A label too long for the room' }]);
    expect(body.querySelector('.drop-menu-row').hasAttribute('title')).toBe(false);
    const row = await point(body, 300, 180);
    expect(row.getAttribute('title')).toBe('A label too long for the room');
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

// Opens the submenu of the first item with the Right arrow and returns its panel.
async function openSubmenu(body) {
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await nextTick();
  await nextTick();
  return body.querySelector('.drop-menu-submenu');
}

describe('DropMenu submenu glyphs', () => {
  it('a submenu row leads with its status dot', async () => {
    const body = await open([
      {
        key: 'move',
        label: 'Move to',
        submenu: [
          { key: 'a', label: 'Backlog', dot: '#f00' },
          { key: 'b', label: 'Done', dot: '#0f0' },
        ],
      },
    ]);
    const rows = (await openSubmenu(body)).querySelectorAll('[role^="menuitem"]');
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row.querySelector('.drop-menu-row-lead .status-dot')).not.toBeNull();
  });

  it('a submenu row leads with its priority mark through the priority slot', async () => {
    const body = await open(
      [
        {
          key: 'prio',
          label: 'Priority',
          submenu: [
            { key: 'high', label: 'High', prio: 'high' },
            { key: 'low', label: 'Low', prio: 'low' },
          ],
        },
      ],
      { slots: { priority: ({ item }) => h('i', { class: 'probe-priority' }, item.key) } },
    );
    const panel = await openSubmenu(body);
    const probes = [...panel.querySelectorAll('.probe-priority')];
    expect(probes.map((el) => el.textContent)).toEqual(['high', 'low']);
  });

  it('a submenu row leads with an avatar for a handle and for nobody', async () => {
    const body = await open([
      {
        key: 'assign',
        label: 'Assign to',
        submenu: [
          { key: 'ana', label: 'Ana', handle: 'ana' },
          { key: 'nobody', label: 'Unassigned', nobody: true },
        ],
      },
    ]);
    const rows = (await openSubmenu(body)).querySelectorAll('[role^="menuitem"]');
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.classList.contains('drop-menu-row-avatar')).toBe(true);
      expect(row.querySelector('.drop-menu-row-lead .avatar')).not.toBeNull();
    }
  });

  it('a submenu with no glyph draws no leading slot', async () => {
    const body = await open([
      {
        key: 'move',
        label: 'Move to',
        submenu: [
          { key: 'a', label: 'A' },
          { key: 'b', label: 'B' },
        ],
      },
    ]);
    const panel = await openSubmenu(body);
    expect(panel.querySelectorAll('[role^="menuitem"]')).toHaveLength(2);
    expect(panel.querySelector('.drop-menu-row-lead')).toBeNull();
  });

  it('a phone sheet draws submenu rows in the main panel with their glyph', async () => {
    const body = await open(
      [{ key: 'move', label: 'Move to', submenu: [{ key: 'a', label: 'Backlog', dot: '#f00' }] }],
      { phone: true, props: { role: 'menuitem' } },
    );
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await nextTick();
    await nextTick();
    const rows = [...body.querySelectorAll('.drop-menu [role^="menuitem"]')];
    expect(rows.map((row) => row.textContent)).toEqual(['Move to', 'Backlog']);
    expect(rows[1].querySelector('.drop-menu-row-lead .status-dot')).not.toBeNull();
    expect(rows[1].classList.contains('drop-menu-row-phone')).toBe(true);
    expect(body.querySelector('.drop-menu-submenu')).toBeNull();
  });
});

describe('DropMenu typed letters', () => {
  it('runs no document shortcut for a typed letter in an open menu', async () => {
    const body = await open([
      { key: 'open', label: 'Open' },
      { key: 'copy', label: 'Copy link' },
    ]);
    const spy = vi.fn();
    document.addEventListener('keydown', spy);
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true, cancelable: true }));
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    document.removeEventListener('keydown', spy);
    expect(spy).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(body.querySelectorAll('[role^="menuitem"]')[1]);
  });
});

describe('DropMenu checkbox rows', () => {
  const rowOf = (body, role) => body.querySelector(`[role="${role}"]`);

  it('leads a checkbox row with a display only native box', async () => {
    const body = await open([{ key: 'a', label: 'A', checked: true }], { props: { role: 'menuitemcheckbox' } });
    const row = rowOf(body, 'menuitemcheckbox');
    const boxes = row.querySelectorAll('input[type="checkbox"]');
    expect(boxes).toHaveLength(1);
    const box = boxes[0];
    expect(row.querySelector('.drop-menu-row-content').firstElementChild.contains(box)).toBe(true);
    expect(box.getAttribute('aria-hidden')).toBe('true');
    expect(box.hasAttribute('inert')).toBe(true);
    expect(box.getAttribute('tabindex')).toBe('-1');
    expect(box.checked).toBe(true);
    expect(row.querySelector('.drop-menu-row-tick')).toBeNull();
  });

  it('keeps the end tick on a radio row and draws no box', async () => {
    const body = await open([{ key: 'a', label: 'A', checked: true }]);
    const row = rowOf(body, 'menuitemradio');
    expect(row.querySelector('input')).toBeNull();
    expect(row.querySelector('.drop-menu-row-tick')).not.toBeNull();
  });

  it('draws the mixed state as an indeterminate box and aria-checked mixed', async () => {
    const body = await open(
      [
        { key: 'a', label: 'A', checked: 'mixed' },
        { key: 'b', label: 'B', checked: false },
      ],
      { props: { role: 'menuitemcheckbox' } },
    );
    const [mixed, off] = body.querySelectorAll('[role="menuitemcheckbox"]');
    expect(mixed.getAttribute('aria-checked')).toBe('mixed');
    expect(mixed.querySelector('input').indeterminate).toBe(true);
    expect(mixed.querySelector('input').checked).toBe(false);
    expect(off.getAttribute('aria-checked')).toBe('false');
    expect(off.querySelector('input').indeterminate).toBe(false);
  });

  it('picks the row once when the box is clicked', async () => {
    const onPick = vi.fn();
    const body = await open([{ key: 'a', label: 'A', checked: false }], {
      props: { role: 'menuitemcheckbox', onPick },
    });
    rowOf(body, 'menuitemcheckbox').querySelector('input').click();
    await nextTick();
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it('shows the note after the label', async () => {
    const body = await open([{ key: 'a', label: 'Select all', note: '3 matches' }], {
      props: { role: 'menuitemcheckbox' },
    });
    const content = rowOf(body, 'menuitemcheckbox').querySelector('.drop-menu-row-content');
    const note = content.querySelector('.drop-menu-row-note');
    expect(note.textContent).toBe('3 matches');
    expect(content.querySelector('.drop-menu-row-label').compareDocumentPosition(note)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('draws the box before the avatar', async () => {
    const body = await open([{ key: 'a', label: 'A', handle: 'ann', checked: true }], {
      props: { role: 'menuitemcheckbox' },
    });
    const row = rowOf(body, 'menuitemcheckbox');
    const box = row.querySelector('input');
    const avatar = row.querySelector('.drop-menu-row-lead');
    expect(box.compareDocumentPosition(avatar)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});

describe('DropMenu search field', () => {
  const people = [
    { key: '', label: 'Unassigned', pinned: true },
    { key: 'ana', label: 'Ana' },
    { key: 'bea', label: 'Bea' },
    { key: 'cal', label: 'Cal' },
  ];
  const searchable = { searchable: true, searchAriaLabel: 'Search people', ariaLabel: 'People' };

  // Types into the field and waits for the narrowed list.
  async function type(body, text) {
    const input = body.querySelector('input');
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await nextTick();
  }

  it('draws no field without searchable', async () => {
    const body = await open(people);
    expect(body.querySelector('input')).toBeNull();
    expect(body.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(body.querySelector('.drop-menu-list')).toBeNull();
  });

  it('draws a field above the list when searchable', async () => {
    const body = await open(people, { props: searchable });
    const input = body.querySelector('input');
    expect(input.getAttribute('aria-label')).toBe('Search people');
    expect(input.closest('[role="menu"]')).toBeNull();
    const list = body.querySelector('[role="menu"]');
    expect(list.getAttribute('aria-label')).toBe('People');
    expect(input.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the search name as the field placeholder', async () => {
    const body = await open(people, { props: { ...searchable, searchAriaLabel: 'Search epics' } });
    expect(body.querySelector('input').getAttribute('placeholder')).toBe('Search epics');
  });

  it('focuses the field on open', async () => {
    const body = await open(people, { props: searchable });
    await nextTick();
    expect(document.activeElement).toBe(body.querySelector('input'));
  });

  it('shows No matches, a separator, then the pinned row in a radio menu', async () => {
    const body = await open(people, { props: searchable });
    await type(body, 'zzz');
    const rows = [...body.querySelector('[role="menu"]').children];
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('No matches');
    expect(rows[0].getAttribute('role')).toBe('presentation');
    expect(rows[1].getAttribute('role')).toBe('separator');
    expect(rows[2].textContent).toContain('Unassigned');
    expect(body.querySelectorAll('[role="menuitemradio"]')).toHaveLength(1);
  });

  it('shows the pinned row, a separator, then No matches in a checkbox menu, with no Select all', async () => {
    const body = await open(people, { props: { ...searchable, role: 'menuitemcheckbox' } });
    await type(body, 'zzz');
    const rows = [...body.querySelector('[role="menu"]').children];
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('Unassigned');
    expect(rows[1].getAttribute('role')).toBe('separator');
    expect(rows[2].textContent).toContain('No matches');
    expect(rows[2].getAttribute('role')).toBe('presentation');
    expect(body.textContent).not.toContain('Select all');
  });

  it('shows only No matches when no pinned row is left to separate it from', async () => {
    const body = await open(people.slice(1), { props: { ...searchable, role: 'menuitemcheckbox' } });
    await type(body, 'zzz');
    const rows = [...body.querySelector('[role="menu"]').children];
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('No matches');
  });

  it('lists only matches after typing', async () => {
    const body = await open(people, { props: searchable });
    await type(body, 'be');
    const labels = [...body.querySelectorAll('[role="menuitemradio"]')].map((r) => r.textContent.trim());
    expect(labels).toEqual(['Unassigned', 'Bea']);
    expect(body.textContent).not.toContain('No matches');
  });

  it('puts the grabber before the field on a phone', async () => {
    const body = await open(people, { phone: true, props: searchable });
    const grabber = body.querySelector('.sheet-grabber');
    expect(
      grabber.compareDocumentPosition(body.querySelector('input')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('keeps the noDataText row for a menu with no items', async () => {
    const body = await open([], { props: { ...searchable, noDataText: 'Nobody here' } });
    expect(body.querySelector('.drop-menu-empty').textContent).toContain('Nobody here');
  });

  it('draws Select all first in a searchable checkbox menu, with the pinned row and a separator after it', async () => {
    const body = await open(people, { props: { ...searchable, role: 'menuitemcheckbox' } });
    let rows = [...body.querySelectorAll('[role="menuitemcheckbox"]')];
    expect(rows[0].textContent).toContain('Select all');
    expect(rows[0].getAttribute('aria-checked')).toBe('false');
    expect(rows[1].textContent).toContain('Unassigned');
    expect(rows[0].parentElement.querySelector('[role="separator"]')).not.toBeNull();
  });

  it('marks Select all mixed with one item ticked and Deselect all when every item is', async () => {
    const some = people.map((p) => (p.key === 'ana' ? { ...p, checked: true } : p));
    let body = await open(some, { props: { ...searchable, role: 'menuitemcheckbox' } });
    expect(body.querySelector('[role="menuitemcheckbox"]').getAttribute('aria-checked')).toBe('mixed');
    app.unmount();
    root.remove();
    const all = people.map((p) => (p.pinned ? p : { ...p, checked: true }));
    body = await open(all, { props: { ...searchable, role: 'menuitemcheckbox' } });
    const first = body.querySelector('[role="menuitemcheckbox"]');
    expect(first.getAttribute('aria-checked')).toBe('true');
    expect(first.textContent).toContain('Deselect all');
  });

  it('draws no Select all in a radio menu', async () => {
    const body = await open(people, { props: searchable });
    expect(body.textContent).not.toContain('Select all');
  });

  it('shows the match count after the label under a query', async () => {
    const body = await open(people, { props: { ...searchable, role: 'menuitemcheckbox' } });
    await type(body, 'a');
    expect(body.querySelector('[role="menuitemcheckbox"]').textContent).toContain('4 matches');
  });

  it('emits pickAll once when Select all is clicked', async () => {
    const onPickAll = vi.fn();
    const body = await open(people, { props: { ...searchable, role: 'menuitemcheckbox', onPickAll } });
    body.querySelector('[role="menuitemcheckbox"]').click();
    await nextTick();
    expect(onPickAll).toHaveBeenCalledTimes(1);
    expect(onPickAll).toHaveBeenCalledWith(['ana', 'bea', 'cal'], true);
  });
});
