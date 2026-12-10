// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/planning', query: {}, params: {}, name: 'planning' }),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));
vi.mock('@/composables/usePlanning.js', async () => {
  const { ref } = await import('vue');
  return { usePlanning: () => ({ state: ref('ready'), reload: () => {} }) };
});
vi.mock('@/composables/useTicketRoute.js', async () => {
  const { ref } = await import('vue');
  return { useTicketRoute: () => ({ code: ref(''), close: () => {}, open: () => {} }) };
});

const batch = vi.hoisted(() => ({ moveTo: vi.fn(), toEdge: vi.fn() }));
vi.mock('@/composables/usePlanningBatchMoves.js', async () => {
  const { usePlanningBatch } = await import('@/composables/usePlanningBatch.js');
  return {
    usePlanningBatchMoves: () => ({ moveTo: batch.moveTo, toEdge: batch.toEdge, isBusy: usePlanningBatch().isBusy }),
  };
});

let app;
let root;
let main;
let overlays;
let modules;

beforeAll(async () => {
  await import('@/components/planning/PlanningMainWindow.vue');
}, 20000);

const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  hash: `${code}-h`,
  ...extra,
});

// Mounts the Planning page on a board with an active sprint of three tickets and a planned sprint of one.
async function mount({ canWrite = true } = {}) {
  vi.resetModules();
  localStorage.clear();
  window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  globalThis.ResizeObserver = class {
    observe() {}

    disconnect() {}
  };
  main = document.createElement('div');
  main.id = 'main';
  overlays = document.createElement('div');
  overlays.id = 'overlays';
  document.body.append(main, overlays);
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: canWrite,
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }],
    team: [],
  };
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useSprints().sprints.value = [
    { code: 'SPRINT-0002', name: 'Checkout', state: 'active' },
    { code: 'SPRINT-0003', name: 'Next', state: 'planned' },
  ];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = [
    ticket('DEV-0001', { sprint: 'SPRINT-0002', points: 5, rank: 1024 }),
    ticket('DEV-0002', { sprint: 'SPRINT-0002', points: 3, rank: 2048 }),
    ticket('DEV-0003', { sprint: 'SPRINT-0002', points: 1, rank: 3072 }),
    ticket('DEV-0004', { sprint: 'SPRINT-0003', points: 2, rank: 1024 }),
  ];
  const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
  const { usePlanningView } = await import('@/composables/usePlanningView.js');
  const PlanningMainWindow = (await import('@/components/planning/PlanningMainWindow.vue')).default;
  root = document.createElement('div');
  main.append(root);
  app = createApp({ render: () => h(PlanningMainWindow) });
  app.mount(root);
  await nextTick();
  modules = {
    selection: usePlanningSelection(),
    view: usePlanningView(),
    batch: (await import('@/composables/usePlanningBatch.js')).usePlanningBatch(),
  };
}

const toolbar = () => document.body.querySelector('[role="toolbar"][aria-label="Selected tickets"]');
const buttons = () => [...toolbar().querySelectorAll('button')];
const button = (name) => buttons().find((b) => b.getAttribute('aria-label') === name);
const disabled = (name) => button(name).getAttribute('aria-disabled') === 'true';
const select = async (...codes) => {
  codes.forEach((c) => modules.selection.toggle(c));
  await nextTick();
};

afterEach(() => {
  app?.unmount();
  root?.remove();
  main?.remove();
  overlays?.remove();
  document.body.innerHTML = '';
  batch.moveTo.mockClear();
  batch.toEdge.mockClear();
  if (modules) modules.batch.progress.value = null;
});

describe('PlanningSelectionBar', () => {
  it('is absent while nothing is selected', async () => {
    await mount();
    expect(toolbar()).toBeNull();
  });

  it('is absent for a viewer', async () => {
    await mount({ canWrite: false });
    modules.selection.toggle('DEV-0001');
    await nextTick();
    expect(modules.selection.count.value).toBe(0);
    expect(toolbar()).toBeNull();
  });

  it('shows the count and the points of the selection under its name', async () => {
    await mount();
    await select('DEV-0001', 'DEV-0002');
    expect(toolbar().getAttribute('aria-label')).toBe('Selected tickets');
    expect(toolbar().textContent).toContain('2 selected · 8 points');
  });

  it('holds its buttons in order with a vertical divider after Select all, after Move to the bottom and before Clear selection', async () => {
    await mount();
    await select('DEV-0001', 'DEV-0002');
    const order = [...toolbar().querySelectorAll('button, hr')].map((el) =>
      el.tagName === 'HR' ? '|' : el.getAttribute('aria-label'),
    );
    expect(order).toEqual([
      'Select all',
      '|',
      'Move to sprint',
      'Move to the top',
      'Move to the bottom',
      '|',
      'Priority',
      'Assignee',
      'More actions',
      '|',
      'Clear selection',
    ]);
    expect(toolbar().querySelectorAll('hr[aria-orientation="vertical"]')).toHaveLength(3);
  });

  it('selects every selectable row with Select all and then disables it', async () => {
    await mount();
    await select('DEV-0001');
    expect(disabled('Select all')).toBe(false);
    button('Select all').click();
    await nextTick();
    expect(modules.selection.selected.value).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003', 'DEV-0004']);
    expect(disabled('Select all')).toBe(true);
  });

  it('clears the selection with Clear selection', async () => {
    await mount();
    await select('DEV-0001');
    button('Clear selection').click();
    await nextTick();
    expect(modules.selection.count.value).toBe(0);
  });

  it('opens a menu of the groups with none ticked, and a pick moves the selection into that group', async () => {
    await mount();
    await select('DEV-0001');
    button('Move to sprint').click();
    await vi.waitFor(() =>
      expect(document.body.querySelector('[aria-label="Move to sprint"][role="menu"]')).not.toBeNull(),
    );
    const items = [...document.body.querySelectorAll('[role="menuitemradio"]')];
    expect(items.map((el) => el.textContent.trim())).toEqual(['SPRINT-0002Active', 'SPRINT-0003', 'Backlog']);
    expect(items.every((el) => el.getAttribute('aria-checked') === 'false')).toBe(true);
    items[1].click();
    await vi.waitFor(() => expect(batch.moveTo).toHaveBeenCalledTimes(1));
    expect(batch.moveTo.mock.calls[0][0].code).toBe('SPRINT-0003');
  });

  it('moves the selection to the top and to the bottom', async () => {
    await mount();
    await select('DEV-0002');
    button('Move to the top').click();
    expect(batch.toEdge).toHaveBeenLastCalledWith('top');
    button('Move to the bottom').click();
    expect(batch.toEdge).toHaveBeenLastCalledWith('bottom');
  });

  it('disables both edge buttons with the reason while the rows are sorted', async () => {
    await mount();
    modules.view.sort.field = 'priority';
    await select('DEV-0002');
    for (const name of ['Move to the top', 'Move to the bottom']) {
      expect(disabled(name)).toBe(true);
      expect(button(name).title).toBe('Sorted by Priority. Sort by planning order to reorder.');
    }
    button('Move to the top').click();
    expect(batch.toEdge).not.toHaveBeenCalled();
    expect(disabled('Move to sprint')).toBe(false);
  });

  it('shows how far a batch is and disables every button while it runs', async () => {
    await mount();
    await select('DEV-0001', 'DEV-0002', 'DEV-0003');
    modules.batch.progress.value = { done: 2, total: 3, verb: 'Moving' };
    await nextTick();
    expect(toolbar().textContent).toContain('Moving 2 of 3');
    for (const b of buttons()) expect(b.getAttribute('aria-disabled')).toBe('true');
  });
});
