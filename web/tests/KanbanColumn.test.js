// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/useLaneSortable.js', () => ({ useLaneSortable: () => {} }));
vi.mock('@/components/board/KanbanCard.vue', () => ({
  default: {
    props: ['ticket'],
    render() {
      return h('div', { class: 'card', role: 'listitem' }, this.ticket.code);
    },
  },
}));

let app;
let root;
let done;
let announce;

const items = (n) => Array.from({ length: n }, (_, i) => ({ code: `D-${i}` }));
const lane = (tickets, total, extra = {}) => ({
  name: 'done',
  tickets,
  total,
  hidden: total - tickets.length,
  ...extra,
});

// Mounts a fresh column with the props, with the board's modules freshly loaded.
async function mount(column, props = {}) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  done = (await import('@/composables/useDoneWindow.js')).useDoneWindow();
  announce = (await import('@/composables/useAnnounce.js')).useAnnounce();
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: props.canWrite !== false,
    columns: [{ name: 'done', resolved: true }],
  };
  useSprints().sprints.value = props.sprint ? [{ state: 'active', start: '2026-11-01' }] : [];
  const KanbanColumn = (await import('@/components/board/KanbanColumn.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(KanbanColumn, { column, filtering: props.filtering ?? false }) });
  app.mount(root);
  await nextTick();
}

const toggle = () => root.querySelector('.kanban-column-show-toggle');

describe('KanbanColumn recent tickets', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('counts the shown tickets of the total and offers show all', async () => {
    await mount(lane(items(8), 28));
    const wip = root.querySelector('.kanban-column-count');
    expect(wip.textContent).toBe('8 of 28');
    expect(wip.getAttribute('aria-label')).toBe('8 of 28 done tickets shown');
    expect(toggle().textContent.trim()).toBe('Show all done');
    expect(toggle().querySelector('svg')).not.toBeNull();
  });

  it('toggles between all and recent, keeps focus and announces', async () => {
    await mount(lane(items(8), 28));
    toggle().focus();
    toggle().click();
    await nextTick();
    expect(done.isShowingAll.value).toBe(true);
    expect(toggle().textContent.trim()).toBe('Show recent only');
    expect(document.activeElement).toBe(toggle());
    await nextTick();
    expect(announce.message.value).toBe('Showing all 28 done tickets');
    toggle().click();
    await nextTick();
    await nextTick();
    expect(announce.message.value).toBe('Showing 8 recent done tickets');
  });

  it('reads the plain count with no label while every ticket shows', async () => {
    await mount(lane(items(28), 28, { hidden: 20 }));
    done.isShowingAll.value = true;
    await nextTick();
    const wip = root.querySelector('.kanban-column-count');
    expect(wip.textContent).toBe('28');
    expect(wip.hasAttribute('aria-label')).toBe(false);
  });

  it('says nothing was done this sprint with an active sprint', async () => {
    await mount(lane([], 28), { sprint: true });
    expect(root.querySelector('[data-empty]').textContent.trim()).toBe('Nothing done this sprint yet.');
  });

  it('says nothing was done in 14 days with no active sprint', async () => {
    await mount(lane([], 28));
    expect(root.querySelector('[data-empty]').textContent.trim()).toBe('Nothing done in the last 14 days.');
  });

  it('says nothing is here for an empty lane and has no toggle', async () => {
    await mount(lane([], 0));
    expect(root.querySelector('[data-empty]').textContent.trim()).toBe('Nothing here.');
    expect(toggle()).toBeNull();
  });

  it('says no tickets match while filtering and has no toggle', async () => {
    await mount(lane([], 0), { filtering: true });
    expect(root.querySelector('[data-empty]').textContent.trim()).toBe('No tickets match the filters.');
    expect(toggle()).toBeNull();
  });

  it('keeps the toggle but drops New ticket on a read-only board', async () => {
    await mount(lane(items(8), 28), { canWrite: false });
    expect(toggle()).not.toBeNull();
    expect(root.querySelector('.kanban-column-new-ticket')).toBeNull();
  });
});
