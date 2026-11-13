// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ code: { value: '' }, open: () => {} }) }));

let app;
let root;

// Mounts a fresh card for the ticket, with the board's modules freshly loaded.
async function mount(ticket) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: true,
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
    const name = accessibleName();
    expect(name).toContain('Bug');
    expect(name).toContain('3 points');
    expect(name).toContain('assigned to Ana Maria Reyes');
    expect(name).not.toContain('AM');
  });

  it('names a single point and says nothing about the assignee of an unassigned card', async () => {
    await mount(ticket({ type: 'epic', points: 1 }));
    const name = accessibleName();
    expect(name).toContain('Epic');
    expect(name).toContain('1 point');
    expect(name).not.toContain('1 points');
    expect(name).not.toMatch(/assign/);
  });

  it('names an assignee the team does not have by handle and has no points text without points', async () => {
    await mount(ticket({ type: 'task', assignee: 'ghost' }));
    const name = accessibleName();
    expect(name).toContain('assigned to ghost');
    expect(name).not.toMatch(/point/);
  });
});
