// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import autofocus from '@/directives/autofocus.js';

let app;
let root;
let emitted;

const epic = (code, extra = {}) => ({ code, title: code, column: 'todo', type: 'epic', ...extra });
const task = (code, extra = {}) => ({
  code,
  title: `Task ${code}`,
  column: 'todo',
  type: 'task',
  parent: 'E-1',
  sprint: 'SP-B',
  points: 3,
  ...extra,
});

const tickets = () => [
  epic('E-1', { title: 'Plan sprints', rank: 1 }),
  epic('E-2', { title: 'Ship board', rank: 2 }),
  epic('E-3', { title: 'Empty epic', rank: 3 }),
  epic('E-4', { title: 'One ticket', rank: 4 }),
  epic('E-5', { title: 'Sprint archive', rank: 5, column: 'done' }),
  task('T-1', { column: 'done', points: 5, rank: 1 }),
  task('T-2', { column: 'done', points: 3, rank: 2 }),
  task('T-3', { points: 5, rank: 3 }),
  task('T-4', { sprint: undefined, rank: 4 }),
  task('T-5', { sprint: undefined, rank: 5 }),
  task('T-6', { parent: 'E-4', sprint: undefined, column: 'done', points: 2, rank: 6 }),
];

// Mounts a fresh card on a project with five epics, with the modules freshly loaded.
async function mount({ state = 'ready', all = tickets(), sheet = false } = {}) {
  vi.resetModules();
  localStorage.clear();
  window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: true,
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }],
    team: [],
  };
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useSprints().sprints.value = [
    { code: 'SP-A', name: 'Alpha', state: 'closed' },
    { code: 'SP-B', name: 'Beta', state: 'active' },
  ];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = all;
  const PlanningEpics = (await import('@/components/planning/PlanningEpics.vue')).default;
  emitted = [];
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({
    render: () =>
      h(PlanningEpics, {
        state,
        sheet,
        onRetry: () => emitted.push(['retry']),
        onOpen: (code) => emitted.push(['open', code]),
      }),
  });
  app.directive('autofocus', autofocus);
  app.mount(root);
  await nextTick();
}

const heads = () => [...root.querySelectorAll('[data-epic]')];
const head = (code) => root.querySelector(`[data-epic="${code}"]`);
const funnel = (code) => root.querySelector(`[data-epic-item="${code}"] [data-epic-pick]`);
const squash = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const buttonNamed = (name) => [...root.querySelectorAll('button')].find((b) => squash(b).startsWith(name));
const type = async (text) => {
  const input = root.querySelector('input');
  input.value = text;
  input.dispatchEvent(new Event('input'));
  await nextTick();
};

describe('PlanningEpics', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('is a complementary landmark named Epics with a tree of epics', async () => {
    await mount();
    expect(root.querySelector('aside[aria-label="Epics"]')).not.toBeNull();
    expect(root.querySelector('[role="tree"]')).not.toBeNull();
    expect(heads().length).toBe(4);
    for (const h of heads()) {
      expect(h.getAttribute('role')).toBe('treeitem');
      expect(h.getAttribute('aria-expanded')).toBe('false');
    }
  });

  it('lists open epics in planning order, then a collapsed Done heading with its count', async () => {
    await mount();
    expect(heads().map((h) => h.dataset.epic)).toEqual(['E-1', 'E-2', 'E-3', 'E-4']);
    const done = buttonNamed('Done');
    expect(done.getAttribute('aria-expanded')).toBe('false');
    expect(done.querySelector('.badge').textContent).toBe('1');
  });

  it("shows each epic's code, title and counts", async () => {
    await mount();
    const first = root.querySelector('[data-epic-item="E-1"]');
    expect(squash(first)).toContain('E-1');
    expect(squash(first)).toContain('Plan sprints');
    expect(squash(first)).toContain('2 of 5 tickets done, 8 of 19 points');
    expect(squash(root.querySelector('[data-epic-item="E-4"]'))).toContain('1 of 1 ticket done');
  });

  it('hides the progress bar from assistive technology', async () => {
    await mount();
    const bar = root.querySelector('[role="progressbar"]');
    expect(bar.getAttribute('aria-hidden')).toBe('true');
  });

  it('names the funnel by state', async () => {
    await mount();
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    expect(funnel('E-1').getAttribute('aria-label')).toBe('Show only its tickets: E-1');
    expect(funnel('E-1').getAttribute('aria-pressed')).toBe('false');
    funnel('E-1').click();
    await nextTick();
    expect(funnel('E-1').getAttribute('aria-label')).toBe('Show all tickets: E-1');
    expect(funnel('E-1').getAttribute('aria-pressed')).toBe('true');
    expect(usePlanningView().filters.epic).toEqual(['E-1']);
    expect(head('E-1').getAttribute('aria-expanded')).toBe('false');
  });

  it('filters by the field and marks the match', async () => {
    await mount();
    await type('ship');
    expect(heads().map((h) => h.dataset.epic)).toEqual(['E-2']);
    expect(root.querySelectorAll('mark').length).toBe(1);
    expect(root.querySelector('.planning-epics-count').textContent).toBe('1 of 5');
  });

  it('opens the Done heading when a done epic matches', async () => {
    await mount();
    await type('archive');
    expect(buttonNamed('Done').getAttribute('aria-expanded')).toBe('true');
    expect(heads().map((h) => h.dataset.epic)).toEqual(['E-5']);
    expect(root.querySelector('.planning-epics-count').textContent).toBe('1 of 5');
  });

  it('reads No epics match. under the field when nothing matches', async () => {
    await mount();
    await type('zzz');
    expect(root.textContent).toContain('No epics match.');
    expect(root.querySelector('[role="tree"]')).toBeNull();
    expect(root.querySelector('.planning-epics-count').textContent).toBe('0 of 5');
  });

  it('reads No epics yet. with no field', async () => {
    await mount({ all: [task('T-1')] });
    expect(root.querySelector('input')).toBeNull();
    expect(root.textContent).toContain('No epics yet.');
  });

  it('shows the header and three placeholders while loading', async () => {
    await mount({ state: 'loading' });
    expect(root.querySelector('aside').getAttribute('aria-busy')).toBe('true');
    expect(root.querySelector('h2').textContent).toBe('Epics');
    expect(root.querySelector('input')).toBeNull();
    expect(root.querySelectorAll('.skeleton-lines').length).toBe(3);
    expect(root.querySelector('[role="tree"]')).toBeNull();
  });

  it('shows the error state with Retry', async () => {
    await mount({ state: 'error' });
    expect(root.textContent).toContain('Cannot load the sprints.');
    buttonNamed('Retry').click();
    expect(emitted).toEqual([['retry']]);
  });

  it('expands an epic into grouped ticket lines', async () => {
    await mount();
    head('E-1').click();
    await nextTick();
    expect(head('E-1').getAttribute('aria-expanded')).toBe('true');
    const item = root.querySelector('[data-epic-item="E-1"]');
    const names = [...item.querySelectorAll('h3')].map(squash);
    expect(names).toEqual(['Beta', 'Backlog']);
    expect(squash(item.querySelector('.planning-epic-ticket-group-state'))).toBe('Active');
    const line = item.querySelector('[data-epic-ticket="T-3"]');
    expect(line.getAttribute('role')).toBe('treeitem');
    expect(line.getAttribute('tabindex')).toBe('-1');
    expect(squash(line)).toContain('T-3');
    expect(squash(line)).toContain('Task T-3');
    expect(squash(line)).toContain('Todo');
    expect(squash(line)).toContain('5');
  });

  it('reads No tickets yet. and 0 of 0 tickets done, 0 of 0 points for an epic with none', async () => {
    await mount();
    head('E-3').click();
    await nextTick();
    const item = root.querySelector('[data-epic-item="E-3"]');
    expect(squash(item)).toContain('No tickets yet.');
    expect(squash(item)).toContain('0 of 0 tickets done, 0 of 0 points');
  });

  it('opens the ticket when a line is picked', async () => {
    await mount();
    head('E-1').click();
    await nextTick();
    root.querySelector('[data-epic-ticket="T-2"]').click();
    expect(emitted).toEqual([['open', 'T-2']]);
  });

  it('takes no key for the slash', async () => {
    await mount();
    const input = root.querySelector('input');
    expect(input.getAttribute('aria-keyshortcuts')).toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    expect(document.activeElement).not.toBe(input);
  });

  it("has one Tab stop for the epics, with the focused epic's funnel and Closed sprints fold after it", async () => {
    await mount({ all: [...tickets(), task('T-7', { sprint: 'SP-A', rank: 7 })] });
    head('E-1').click();
    await nextTick();
    const stops = [...root.querySelectorAll('[role="tree"] *')].filter((el) => el.tabIndex === 0);
    expect(stops.length).toBe(3);
    expect(stops[0]).toBe(head('E-1'));
    expect(stops[1]).toBe(funnel('E-1'));
    expect(squash(stops[2])).toContain('Closed sprints');
    for (const code of ['E-2', 'E-3', 'E-4']) expect(funnel(code).tabIndex).toBe(-1);
  });

  it('names each epic from its code and title only', async () => {
    await mount();
    head('E-1').click();
    await nextTick();
    const ids = head('E-1').getAttribute('aria-labelledby').split(' ');
    const names = ids.map((id) => squash(root.querySelector(`[id="${id}"]`)));
    expect(names).toEqual(['E-1', 'Plan sprints']);
  });

  it('names the card Epics outside a sheet only', async () => {
    await mount();
    expect(root.querySelector('.planning-epics').getAttribute('aria-label')).toBe('Epics');
    app.unmount();
    root.remove();
    await mount({ sheet: true });
    expect(root.querySelector('.planning-epics').hasAttribute('aria-label')).toBe(false);
  });

  it('keeps role alert off the error state of the card, and disables Retry while it works', async () => {
    await mount({ state: 'error' });
    expect(root.querySelector('[role="alert"]')).toBeNull();
    expect(root.textContent).toContain('Cannot load the sprints.');
    const retry = buttonNamed('Retry');
    retry.click();
    await nextTick();
    expect(retry.disabled).toBe(true);
    expect(retry.getAttribute('aria-busy')).toBe('true');
  });

  it('draws no count while loading', async () => {
    await mount({ state: 'loading' });
    expect(root.querySelector('.planning-epics-count')).toBeNull();
  });

  it('draws no count when the load failed', async () => {
    await mount({ state: 'error' });
    expect(root.querySelector('.planning-epics-count')).toBeNull();
  });

  it('reads points with their unit', async () => {
    await mount({ all: [...tickets(), task('T-8', { parent: 'E-3', points: 1, sprint: undefined, rank: 8 })] });
    expect(squash(root.querySelector('[data-epic-item="E-3"]'))).toContain('0 of 1 ticket done, 0 of 1 point');
    expect(squash(root.querySelector('[data-epic-item="E-3"]'))).not.toContain('1 points');
    head('E-1').click();
    await nextTick();
    const badge = root.querySelector('[data-epic-ticket="T-3"] .planning-epic-ticket-points');
    expect(squash(badge)).toBe('5 points');
    expect(badge.getAttribute('title')).toBe('5 points');
  });
});
