// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: () => {} }) }));

let app;
let root;

// Mounts a fresh row for the ticket, with the board's modules freshly loaded.
async function mount(ticket) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: true,
    columns: [{ name: 'todo' }],
    team: [{ handle: 'ana', name: 'Ana Maria Reyes', kind: 'human' }],
  };
  const PlanningRow = (await import('@/components/planning/PlanningRow.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(PlanningRow, { ticket }) });
  app.mount(root);
  await nextTick();
}

// The text a screen reader reads from the row button: its content, with aria-hidden subtrees skipped.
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
  walk(root.querySelector('.planning-row-button'));
  return pieces.join(' ').replace(/\s+/g, ' ').trim();
}

const ticket = (extra) => ({ code: 'T-1', title: 'A title', column: 'todo', priority: 'high', ...extra });

describe('PlanningRow accessible name', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('names the type, the assignee in full and the points', async () => {
    await mount(ticket({ type: 'bug', assignee: 'ana', points: 3 }));
    expect(accessibleName()).toBe('Bug T-1 A title Todo high priority assigned to Ana Maria Reyes 3 points');
  });

  it('names an unassigned ticket and a single point', async () => {
    await mount(ticket({ type: 'feature', points: 1 }));
    expect(accessibleName()).toBe('Feature T-1 A title Todo high priority unassigned 1 point');
  });

  it('names an assignee the team does not have by handle and has no points text without points', async () => {
    await mount(ticket({ type: 'task', assignee: 'ghost' }));
    expect(accessibleName()).toBe('Task T-1 A title Todo high priority assigned to ghost');
  });

  it('names one label after the title', async () => {
    await mount(ticket({ type: 'bug', labels: ['web'] }));
    expect(accessibleName()).toBe('Bug T-1 A title label web Todo high priority unassigned');
  });

  it.each([
    [['web', 'cli'], 'labels web and cli'],
    [['web', 'cli', 'docs'], 'labels web, cli, and docs'],
  ])('names the labels %j as one phrase', async (labels, phrase) => {
    await mount(ticket({ type: 'bug', labels }));
    expect(accessibleName()).toBe(`Bug T-1 A title ${phrase} Todo high priority unassigned`);
  });
});

describe('PlanningRow labels', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it.each([[{ labels: [] }], [{}]])('has no label phrase, chips or labelled grid for %j', async (extra) => {
    await mount(ticket({ type: 'bug', ...extra }));
    expect(accessibleName()).toBe('Bug T-1 A title Todo high priority unassigned');
    expect(root.querySelectorAll('.chip').length).toBe(0);
    expect(root.querySelector('.planning-row-labels')).toBeNull();
    expect(root.querySelector('.planning-row-grid-labelled')).toBeNull();
  });

  it('draws one chip per label in order', async () => {
    await mount(ticket({ type: 'bug', labels: ['web', 'cli', 'docs'] }));
    const texts = [...root.querySelectorAll('.planning-row-labels .chip')].map((c) => c.textContent.trim());
    expect(texts).toEqual(['web', 'cli', 'docs']);
  });
});
