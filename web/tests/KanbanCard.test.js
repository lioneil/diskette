// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ code: { value: '' }, open: () => {} }) }));

const show = vi.fn();
const menuCode = await vi.hoisted(async () => {
  const { ref } = await import('vue');
  return ref('');
});
vi.mock('@/composables/useTicketContextMenu.js', () => ({
  useTicketContextMenu: () => ({ menuFor: () => ({ show }), isOpenFor: (code) => menuCode.value === code }),
}));

let app;
let root;

// Mounts a fresh card for the ticket, with the board's modules freshly loaded.
async function mount(ticket, sprints = true) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: true,
    sprints,
    columns: [{ name: 'todo' }],
    team: [{ handle: 'ana', name: 'Ana Maria Reyes', kind: 'human' }],
  };
  const KanbanCard = (await import('@/components/board/KanbanCard.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(KanbanCard, { ticket }) });
  app.component('RouterLink', (_props, { slots }) => h('a', slots.default?.()));
  app.mount(root);
  await nextTick();
}

// The text a screen reader reads from the card link: its content, with aria-hidden subtrees skipped.
function accessibleName() {
  const pieces = [];
  const walk = (node) => {
    if (node.nodeType === 3) {
      pieces.push(node.textContent);
    } else if (node.nodeType === 1 && node.getAttribute('aria-hidden') !== 'true') {
      node.childNodes.forEach(walk);
      pieces.push(' ');
    }
  };
  walk(root.querySelector('.kanban-card'));
  return pieces.join(' ').replace(/\s+/g, ' ').trim();
}

const ticket = (extra) => ({ code: 'T-1', title: 'A title', column: 'todo', priority: 'high', ...extra });

describe('KanbanCard accessible name', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('names the type, the points and the assignee in full', async () => {
    await mount(ticket({ type: 'bug', assignee: 'ana', points: 3 }));
    expect(accessibleName()).toBe('Bug T-1 3 points A title high assigned to Ana Maria Reyes');
  });

  it('names a single point and says nothing about the assignee of an unassigned card', async () => {
    await mount(ticket({ type: 'epic', points: 1 }));
    expect(accessibleName()).toBe('Epic T-1 1 point A title high');
  });

  it('names an assignee the team does not have by handle and has no points text without points', async () => {
    await mount(ticket({ type: 'task', assignee: 'ghost' }));
    expect(accessibleName()).toBe('Task T-1 A title high assigned to ghost');
  });
});

describe('KanbanCard context menu gestures', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    show.mockClear();
  });

  it("opens the card's menu at the pointer on a right click", async () => {
    await mount(ticket({ type: 'task' }));
    const card = root.querySelector('.kanban-card');
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 80 });
    card.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(show).toHaveBeenCalledWith(card, card, { x: 120, y: 80 });
  });

  it('opens the menu under the card on the Menu key and on Shift+F10', async () => {
    await mount(ticket({ type: 'task' }));
    const card = root.querySelector('.kanban-card');
    card.focus();
    const menuKey = new KeyboardEvent('keydown', { key: 'ContextMenu', bubbles: true, cancelable: true });
    card.dispatchEvent(menuKey);
    expect(menuKey.defaultPrevented).toBe(true);
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true }));
    expect(show).toHaveBeenCalledTimes(2);
    expect(show.mock.calls[0][0]).toBe(card);
  });

  it('ignores other keys', async () => {
    await mount(ticket({ type: 'task' }));
    const card = root.querySelector('.kanban-card');
    for (const init of [{ key: 'Enter' }, { key: 'F10' }, { key: 'a', shiftKey: true }]) {
      const e = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
      card.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
    }
    expect(show).not.toHaveBeenCalled();
  });

  it('keeps the ring class on the card while its menu is open and drops it when the menu closes', async () => {
    menuCode.value = 'T-1';
    await mount(ticket({ type: 'task' }));
    const card = root.querySelector('.kanban-card');
    expect(card.classList.contains('kanban-card-menu-open')).toBe(true);
    menuCode.value = '';
    await nextTick();
    expect(card.classList.contains('kanban-card-menu-open')).toBe(false);
    menuCode.value = 'T-2';
    await nextTick();
    expect(card.classList.contains('kanban-card-menu-open')).toBe(false);
  });

  describe('long press', () => {
    const touch = (type, init) =>
      new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 1, ...init });

    afterEach(() => vi.useRealTimers());

    it("opens the card's menu at the touch point after 500 ms of a still touch", async () => {
      vi.useFakeTimers();
      await mount(ticket({ type: 'task' }));
      const card = root.querySelector('.kanban-card');
      card.dispatchEvent(touch('pointerdown', { clientX: 40, clientY: 90 }));
      vi.advanceTimersByTime(500);
      expect(show).toHaveBeenCalledWith(card, card, { x: 40, y: 90 });
    });

    it('opens no menu when the touch moves 11 px first', async () => {
      vi.useFakeTimers();
      await mount(ticket({ type: 'task' }));
      const card = root.querySelector('.kanban-card');
      card.dispatchEvent(touch('pointerdown', { clientX: 40, clientY: 90 }));
      card.dispatchEvent(touch('pointermove', { clientX: 40, clientY: 101 }));
      vi.advanceTimersByTime(600);
      expect(show).not.toHaveBeenCalled();
    });

    it('the click after a long press does not follow the link', async () => {
      vi.useFakeTimers();
      await mount(ticket({ type: 'task' }));
      const card = root.querySelector('.kanban-card');
      card.dispatchEvent(touch('pointerdown', { clientX: 40, clientY: 90 }));
      vi.advanceTimersByTime(500);
      const click = new MouseEvent('click', { bubbles: true, cancelable: true });
      card.dispatchEvent(click);
      expect(click.defaultPrevented).toBe(true);
    });
  });
});

describe('KanbanCard cover', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  const path = 'docs/dev/todo/T-1/T-1-ticket-a-title.md';

  it('shows no cover for a ticket without an image', async () => {
    await mount(ticket({ type: 'task', path }));
    expect(root.querySelector('.kanban-card-cover')).toBeNull();
  });

  it('loads a relative image from the project files, resolved against the ticket file', async () => {
    await mount(ticket({ type: 'task', path, cover: 'assets/mock up.png' }));
    const img = root.querySelector('.kanban-card-cover');
    expect(img.getAttribute('src')).toBe('/files/docs/dev/todo/T-1/assets/mock%20up.png');
    expect(img.getAttribute('alt')).toBe('');
  });

  it('loads an https image as it is and refuses any other scheme', async () => {
    await mount(ticket({ type: 'task', path, cover: 'https://example.com/a.png' }));
    expect(root.querySelector('.kanban-card-cover').getAttribute('src')).toBe('https://example.com/a.png');
    app.unmount();
    root.remove();
    await mount(ticket({ type: 'task', path, cover: 'javascript:alert(1)' }));
    expect(root.querySelector('.kanban-card-cover')).toBeNull();
  });

  it('drops a cover that fails to load', async () => {
    await mount(ticket({ type: 'task', path, cover: 'missing.png' }));
    root.querySelector('.kanban-card-cover').dispatchEvent(new Event('error'));
    await nextTick();
    expect(root.querySelector('.kanban-card-cover')).toBeNull();
  });
});

describe('KanbanCard sprint code', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('shows the sprint code with sprints on', async () => {
    await mount(ticket({ type: 'task', sprint: 'SPRINT-0001' }));
    expect(root.textContent).toContain('SPRINT-0001');
  });

  it('leaves the sprint code out while sprints are off', async () => {
    await mount(ticket({ type: 'task', sprint: 'SPRINT-0001' }), false);
    expect(root.textContent).not.toContain('SPRINT-0001');
    expect(root.querySelector('.kanban-card-sprint')).toBeNull();
  });
});
