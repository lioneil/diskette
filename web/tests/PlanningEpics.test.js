// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import autofocus from '@/directives/autofocus.js';

const newEpic = vi.hoisted(() => vi.fn());
vi.mock('@/composables/usePlanningNewTicket.js', () => ({
  usePlanningNewTicket: () => ({ newEpic, newTicketIn: () => {} }),
}));

const ask = vi.hoisted(() => vi.fn(async () => true));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => ({ ask }) }));
const api = vi.hoisted(() => ({ archiveTicket: vi.fn(async () => ({})), deleteTicket: vi.fn(async () => ({})) }));
vi.mock('@/api/tickets.js', () => api);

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
async function mount({ state = 'ready', all = tickets(), sheet = false, canWrite = true } = {}) {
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
        onNew: () => emitted.push(['new']),
      }),
  });
  app.directive('autofocus', autofocus);
  app.mount(root);
  await nextTick();
}

const heads = () => [...root.querySelectorAll('[data-epic]')];
const head = (code) => root.querySelector(`[data-epic="${code}"]`);
const squash = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const buttonNamed = (name) => [...root.querySelectorAll('button')].find((b) => squash(b).startsWith(name));
const actions = (code) => root.querySelector(`button[aria-label="Actions for ${code}"]`);
const menuLabels = () =>
  [...document.querySelectorAll('[role="menu"]:not(.fade-transition-leaving) [role="menuitem"]')].map((el) =>
    squash(el),
  );
const settle = async () => {
  await nextTick();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
};
const pickItem = async (code, label) => {
  actions(code).click();
  await settle();
  const item = [...document.querySelectorAll('[role="menu"]:not(.fade-transition-leaving) [role="menuitem"]')].find(
    (el) => squash(el) === label,
  );
  item.click();
  await vi.waitFor(() => expect(ask).toHaveBeenCalled());
  await settle();
};
const plus = () => root.querySelector('button[aria-label="New epic"]');

describe('PlanningEpics', () => {
  afterEach(() => {
    newEpic.mockReset();
    ask.mockClear();
    api.archiveTicket.mockClear();
    app?.unmount();
    root?.remove();
  });

  it('is a complementary landmark named Epics with a list of epics', async () => {
    await mount();
    expect(root.querySelector('aside[aria-label="Epics"]')).not.toBeNull();
    expect(root.querySelector('[role="list"][aria-label="Epics"]')).not.toBeNull();
    expect(heads().length).toBe(4);
    for (const h of heads()) expect(h.tagName).toBe('BUTTON');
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

  it('reads No epics yet. and shows New epic for a writer', async () => {
    await mount({ all: [task('T-1')] });
    expect(root.querySelector('input')).toBeNull();
    expect(root.textContent).toContain('No epics yet.');
    expect(plus()).not.toBeNull();
  });

  it('shows the header and three placeholders while loading', async () => {
    await mount({ state: 'loading' });
    expect(root.querySelector('aside').getAttribute('aria-busy')).toBe('true');
    expect(root.querySelector('h2').textContent).toBe('Epics');
    expect(root.querySelectorAll('.skeleton-lines').length).toBe(3);
    expect(root.querySelector('[role="list"]')).toBeNull();
    expect(plus()).toBeNull();
  });

  it('shows the error state with Retry', async () => {
    await mount({ state: 'error' });
    expect(root.textContent).toContain('Cannot load the sprints.');
    expect(plus()).toBeNull();
    buttonNamed('Retry').click();
    expect(emitted).toEqual([['retry']]);
  });

  it('reads 0 of 0 tickets done, 0 of 0 points for an epic with none', async () => {
    await mount();
    expect(squash(root.querySelector('[data-epic-item="E-3"]'))).toContain('0 of 0 tickets done, 0 of 0 points');
  });

  it('opens the epic when its button is pressed', async () => {
    await mount();
    head('E-2').click();
    expect(emitted).toEqual([['open', 'E-2']]);
  });

  it('leaves Enter and Space to the button', async () => {
    await mount();
    for (const key of ['Enter', ' ']) {
      const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      head('E-1').dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
    }
    // A real button turns each of these keys into one click; the list adds none.
    expect(emitted).toEqual([]);
  });

  it("puts the New epic button, the open list stop, the Done heading, then the done list stop in Tab order, each list stop followed by its epic's actions button", async () => {
    await mount();
    buttonNamed('Done').click();
    await nextTick();
    const stops = [...root.querySelectorAll('button')].filter((el) => el.tabIndex === 0);
    expect(stops[0]).toBe(plus());
    expect(stops[1]).toBe(head('E-1'));
    expect(stops[2]).toBe(actions('E-1'));
    expect(squash(stops[3])).toContain('Done');
    expect(stops[4]).toBe(head('E-5'));
    expect(stops[5]).toBe(actions('E-5'));
    expect(stops.length).toBe(6);
    for (const code of ['E-2', 'E-3', 'E-4']) {
      expect(head(code).tabIndex).toBe(-1);
      expect(actions(code).tabIndex).toBe(-1);
    }
  });

  it('gives each epic, open and done, an actions button named for it', async () => {
    await mount();
    buttonNamed('Done').click();
    await nextTick();
    for (const code of ['E-1', 'E-2', 'E-3', 'E-4', 'E-5']) {
      const button = actions(code);
      expect(button).not.toBeNull();
      expect(button.getAttribute('aria-haspopup')).toBe('menu');
      expect(button.getAttribute('aria-expanded')).toBe('false');
    }
  });

  it("opens the epic's menu from its actions button, with the writer's items", async () => {
    await mount();
    actions('E-1').click();
    await settle();
    expect(menuLabels()).toEqual([
      'Open',
      'Show only its tickets',
      'New ticket in this epic',
      'Copy link',
      'Archive',
      'Delete permanently',
    ]);
    expect(actions('E-1').getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('[data-epic-item="E-1"]').classList.contains('planning-epic-open')).toBe(true);
    actions('E-1').click();
    await settle();
    expect(actions('E-1').getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('[data-epic-item="E-1"]').classList.contains('planning-epic-open')).toBe(false);
  });

  it('opens the menu of a done epic on a right click, and of an epic on Shift+F10', async () => {
    await mount();
    buttonNamed('Done').click();
    await nextTick();
    const right = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 20, clientY: 30 });
    root.querySelector('[data-epic-item="E-5"]').dispatchEvent(right);
    await settle();
    expect(right.defaultPrevented).toBe(true);
    expect(menuLabels()).toContain('Delete permanently');
    expect(actions('E-5').getAttribute('aria-expanded')).toBe('true');
    app.unmount();
    root.remove();
    await mount();
    head('E-2').focus();
    head('E-2').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true }),
    );
    await settle();
    expect(menuLabels()).toContain('Show only its tickets');
    expect(actions('E-2').getAttribute('aria-expanded')).toBe('true');
  });

  it('shows a reader Open, Show only its tickets and Copy link', async () => {
    await mount({ canWrite: false });
    actions('E-1').click();
    await settle();
    expect(menuLabels()).toEqual(['Open', 'Show only its tickets', 'Copy link']);
  });

  it('focuses the next open epic after an epic is archived from its menu', async () => {
    await mount();
    await pickItem('E-1', 'Archive');
    expect(api.archiveTicket).toHaveBeenCalledWith('E-1');
    expect(head('E-1')).toBeNull();
    expect(document.activeElement).toBe(head('E-2'));
  });

  it('focuses the previous open epic, never the done list, after the last open epic is archived', async () => {
    await mount();
    buttonNamed('Done').click();
    await nextTick();
    await pickItem('E-4', 'Archive');
    expect(api.archiveTicket).toHaveBeenCalledWith('E-4');
    expect(head('E-5')).not.toBeNull();
    expect(document.activeElement).toBe(head('E-3'));
  });

  it('spaces the New epic button and the actions slot by 8 px', async () => {
    await mount({ sheet: true });
    expect(root.querySelector('.planning-epics-actions').classList.contains('flex-gap-small')).toBe(true);
  });

  it('shows the New epic button for a writer', async () => {
    await mount();
    expect(plus().getAttribute('title')).toBe('New epic');
    expect(plus().getAttribute('aria-keyshortcuts')).toBe('Shift+N');
    const count = root.querySelector('.planning-epics-count');
    expect(count.compareDocumentPosition(plus()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows no New epic button for a viewer', async () => {
    await mount({ canWrite: false });
    expect(plus()).toBeNull();
    app.unmount();
    root.remove();
    await mount({ canWrite: false, all: [] });
    expect(plus()).toBeNull();
  });

  it('opens New epic when the + is pressed', async () => {
    await mount();
    plus().click();
    expect(newEpic).toHaveBeenCalledTimes(1);
    expect(emitted).toEqual([]);
  });

  it('asks the sheet to open New epic when its + is pressed', async () => {
    await mount({ sheet: true });
    plus().click();
    expect(emitted).toEqual([['new']]);
    expect(newEpic).not.toHaveBeenCalled();
  });

  it('reads the count of every epic, open and done', async () => {
    await mount();
    expect(root.querySelector('.planning-epics-count').textContent).toBe('5');
  });

  it('shows the code and title in the epic button', async () => {
    await mount();
    expect(squash(head('E-1'))).toContain('E-1');
    expect(squash(head('E-1'))).toContain('Plan sprints');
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
    expect(plus()).toBeNull();
  });

  it('draws no count when the load failed', async () => {
    await mount({ state: 'error' });
    expect(root.querySelector('.planning-epics-count')).toBeNull();
    expect(plus()).toBeNull();
  });

  it('reads points with their unit', async () => {
    await mount({ all: [...tickets(), task('T-8', { parent: 'E-3', points: 1, sprint: undefined, rank: 8 })] });
    expect(squash(root.querySelector('[data-epic-item="E-3"]'))).toContain('0 of 1 ticket done, 0 of 1 point');
    expect(squash(root.querySelector('[data-epic-item="E-3"]'))).not.toContain('1 points');
  });
});
