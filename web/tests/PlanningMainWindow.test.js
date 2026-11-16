// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const planning = vi.hoisted(() => ({ state: 'loading' }));
vi.mock('@/composables/usePlanning.js', () => ({
  usePlanning: () => ({ state: ref(planning.state), reload: () => {} }),
}));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ code: ref(''), close: () => {} }) }));

let app;
let root;

// Mounts a fresh page on a board the user can write to, with the board's modules freshly loaded.
async function mount({ canWrite = true, tickets = [] } = {}) {
  vi.resetModules();
  localStorage.clear();
  window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: canWrite,
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }],
    team: [],
  };
  if (tickets.length) {
    const { useSprints } = await import('@/composables/useSprints.js');
    const { useBoard } = await import('@/composables/useBoard.js');
    useSprints().sprints.value = [{ code: 'SPRINT-0003', name: 'Checkout', state: 'active' }];
    useSprints().isLoaded.value = true;
    useBoard().tickets.value = tickets;
  }
  const PlanningMainWindow = (await import('@/components/planning/PlanningMainWindow.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(PlanningMainWindow) });
  app.mount(root);
  await nextTick();
}

// The text a screen reader reads from the button: its content, with aria-hidden subtrees skipped.
function accessibleName(button) {
  const pieces = [];
  const walk = (node) => {
    if (node.nodeType === 3) {
      pieces.push(node.textContent);
    } else if (node.nodeType === 1 && node.getAttribute('aria-hidden') !== 'true') {
      node.childNodes.forEach(walk);
      pieces.push(' ');
    }
  };
  walk(button);
  return pieces.join(' ').replace(/\s+/g, ' ').trim();
}

describe('PlanningMainWindow Plan a sprint button', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('is named Plan a sprint and names its key', async () => {
    await mount();
    const button = root.querySelector('.planning-main-window-plan');
    expect(button.querySelector('kbd, .kbd')).not.toBeNull();
    expect(accessibleName(button)).toBe('Plan a sprint');
    expect(button.getAttribute('aria-keyshortcuts')).toBe('N');
  });
});

const ticket = (code, extra = {}) => ({
  code,
  title: `Ticket ${code}`,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  sprint: 'SPRINT-0003',
  ...extra,
});

const buttonNamed = (name) => [...root.querySelectorAll('button')].find((b) => accessibleName(b).startsWith(name));

describe('PlanningMainWindow filter and sort', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    planning.state = 'loading';
  });

  it('shows No tickets match and Clear filters when nothing matches', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001', { labels: ['ui'] })] });
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    usePlanningView().filters.label = ['nothing-has-this'];
    usePlanningFilter().text.value = 'zzz';
    await nextTick();
    expect(root.textContent).toContain('No tickets match');
    expect(root.textContent).toContain('No ticket in a sprint or the backlog matches the search and filters.');
    buttonNamed('Clear filters').click();
    await nextTick();
    expect(usePlanningView().filters.label).toEqual([]);
    expect(usePlanningFilter().text.value).toBe('');
    expect(root.querySelector('[data-code="PLN-0001"]')).not.toBeNull();
    expect(root.textContent).not.toContain('No ticket in a sprint or the backlog matches');
  });

  it('offers the filters and the sort to a read-only viewer', async () => {
    planning.state = 'ready';
    await mount({ canWrite: false, tickets: [ticket('PLN-0001')] });
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    for (const name of ['Type', 'Priority', 'Assignee', 'Label', 'Column', 'Epic'])
      expect(buttonNamed(name)).toBeTruthy();
    expect(root.querySelector('button[aria-label^="Sort by"]')).not.toBeNull();
    usePlanningView().pickSort('priority');
    await nextTick();
    expect(root.textContent).not.toContain('Drag a row onto another group');
    expect(root.querySelector('[data-planning-handle], .planning-row-handle')).toBeNull();
  });

  it('shows why reordering is off while sorted', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001')] });
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    expect(root.textContent).not.toContain('Sorted by');
    usePlanningView().pickSort('priority');
    await nextTick();
    expect(root.querySelector('.planning-sorted-note').textContent.trim()).toBe(
      'Sorted by Priority. Drag a row onto another group to move it.',
    );
  });

  it('draws no Done line in a group of only done rows', async () => {
    planning.state = 'ready';
    await mount({
      tickets: [ticket('PLN-0001', { rank: 1, column: 'done' }), ticket('PLN-0002', { rank: 2, column: 'done' })],
    });
    expect(root.querySelectorAll('.planning-rows [data-code]')).toHaveLength(2);
    expect(root.textContent).not.toContain('Done · 2');
  });

  it('draws the Done line above the first done row', async () => {
    planning.state = 'ready';
    await mount({
      tickets: [
        ticket('PLN-0001', { rank: 1 }),
        ticket('PLN-0002', { rank: 2, column: 'done' }),
        ticket('PLN-0003', { rank: 3 }),
      ],
    });
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    const items = () => [...root.querySelectorAll('.planning-rows > li')];
    const done = items().findIndex((li) => li.textContent.includes('Done · 1'));
    expect(done).toBe(2);
    expect(items()[done + 1].getAttribute('data-code')).toBe('PLN-0002');
    expect(items()[done].hasAttribute('data-code')).toBe(false);
    usePlanningView().pickSort('done-last');
    await nextTick();
    expect(root.textContent).not.toContain('Done · 1');
  });
});
