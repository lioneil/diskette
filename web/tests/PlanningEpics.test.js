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

// Mounts the card in a new root, with the modules as they are loaded.
async function mountCard({ state, sheet }) {
  const PlanningEpics = (await import('@/components/planning/PlanningEpics.vue')).default;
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
}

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
  emitted = [];
  await mountCard({ state, sheet });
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
const searchButton = () => root.querySelector('button[aria-label="Search epics"]');
const field = () => root.querySelector('input[aria-label="Search epics"]');
const typeQuery = async (text) => {
  searchButton().click();
  await settle();
  field().value = text;
  field().dispatchEvent(new Event('input', { bubbles: true }));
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

  it("puts the search button, the New epic button, the open list stop, the Done heading, then the done list stop in Tab order, each list stop followed by its epic's actions button", async () => {
    await mount();
    buttonNamed('Done').click();
    await nextTick();
    const stops = [...root.querySelectorAll('button')].filter((el) => el.tabIndex === 0);
    expect(stops[0]).toBe(searchButton());
    expect(stops[1]).toBe(plus());
    expect(stops[2]).toBe(head('E-1'));
    expect(stops[3]).toBe(actions('E-1'));
    expect(squash(stops[4])).toContain('Done');
    expect(stops[5]).toBe(head('E-5'));
    expect(stops[6]).toBe(actions('E-5'));
    expect(stops.length).toBe(7);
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

  it('spaces the header and the actions slot by 8 px', async () => {
    await mount({ sheet: true });
    expect(root.querySelector('.planning-epics-header').classList.contains('flex-gap-small')).toBe(true);
  });

  it('shows a search button named Search epics, titled with Shift+F, before New epic in Tab order', async () => {
    await mount();
    const button = searchButton();
    expect(button.getAttribute('title')).toBe('Search epics (Shift+F)');
    expect(button.getAttribute('aria-keyshortcuts')).toBe('Shift+F');
    const buttons = [...root.querySelectorAll('button')];
    expect(buttons.indexOf(button)).toBeLessThan(buttons.indexOf(plus()));
  });

  it('shows no search button while loading, on error, or with no epics', async () => {
    for (const options of [{ state: 'loading' }, { state: 'error' }, { all: [] }]) {
      await mount(options);
      expect(searchButton()).toBeNull();
      app.unmount();
      root.remove();
    }
  });

  it('opens the search field with focus when the search button is pressed', async () => {
    await mount();
    searchButton().click();
    await settle();
    expect(root.querySelector('.search-header[data-open]')).not.toBeNull();
    expect(document.activeElement).toBe(field());
    expect(field().getAttribute('aria-label')).toBe('Search epics');
  });

  it('narrows both lists as the user types, and keeps the Done heading as the viewer left it', async () => {
    await mount();
    await typeQuery('sprint');
    expect(heads().map((h) => h.dataset.epic)).toEqual(['E-1']);
    const done = buttonNamed('Done');
    expect(done.querySelector('.badge').textContent).toBe('1');
    expect(done.getAttribute('aria-expanded')).toBe('false');
    expect(head('E-5')).toBeNull();
  });

  it('shows the Done heading with its count, still closed, when only a done epic matches', async () => {
    await mount();
    await typeQuery('archive');
    expect(heads()).toHaveLength(0);
    const done = buttonNamed('Done');
    expect(done.querySelector('.badge').textContent).toBe('1');
    expect(done.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('[role="list"][aria-label="Done epics"]')).toBeNull();
    expect(root.textContent).not.toContain('No epics match');
  });

  it('announces the number of matches once typing pauses', async () => {
    await mount();
    const { useAnnounce } = await import('@/composables/useAnnounce.js');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      searchButton().click();
      await nextTick();
      await nextTick();
      field().value = 'sprint';
      field().dispatchEvent(new Event('input', { bubbles: true }));
      await nextTick();
      vi.advanceTimersByTime(499);
      expect(useAnnounce().message.value).toBe('');
      vi.advanceTimersByTime(1);
      await nextTick();
      await nextTick();
      expect(useAnnounce().message.value).toBe('2 epics match');
    } finally {
      vi.useRealTimers();
    }
  });

  it('hides the Done heading when no done epic matches', async () => {
    await mount();
    await typeQuery('board');
    expect(heads().map((h) => h.dataset.epic)).toEqual(['E-2']);
    expect(buttonNamed('Done')).toBeUndefined();
  });

  it('shows No epics match when nothing matches', async () => {
    await mount();
    await typeQuery('zzz');
    expect(squash(root.querySelector('.planning-epics-scroll'))).toBe('No epics match');
  });

  it('moves focus to the first epic on Down from the field', async () => {
    await mount();
    searchButton().click();
    await settle();
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    field().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(head('E-1'));
  });

  it('closes on Escape, empties the query and focuses the search button', async () => {
    await mount();
    await typeQuery('sprint');
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    field().dispatchEvent(event);
    await vi.waitFor(() => expect(root.querySelector('.search-header[data-open]')).toBeNull());
    expect(event.defaultPrevented).toBe(true);
    expect(heads().length).toBe(4);
    expect(document.activeElement).toBe(searchButton());
  });

  it('opens its own search when Shift+F asks the side card', async () => {
    await mount();
    const { usePlanningEpicsSearch } = await import('@/composables/usePlanningEpicsSearch.js');
    const { usePlanningEpicsSheetState } = await import('@/composables/usePlanningEpicsSheetState.js');
    usePlanningEpicsSheetState().wide.value = true;
    expect(usePlanningEpicsSearch().request()).toBe(true);
    await settle();
    expect(document.activeElement).toBe(field());
  });

  it("leaves a request for the sheet's card to that card while the area is narrow", async () => {
    await mount({ sheet: true });
    const { usePlanningEpicsSearch } = await import('@/composables/usePlanningEpicsSearch.js');
    const { usePlanningEpicsSheetState } = await import('@/composables/usePlanningEpicsSheetState.js');
    usePlanningEpicsSheetState().wide.value = false;
    usePlanningEpicsSearch().canSearch.value = true;
    expect(usePlanningEpicsSearch().request()).toBe(true);
    await settle();
    expect(document.activeElement).toBe(field());
    expect(usePlanningEpicsSearch().isRequested.value).toBe(false);
  });

  it('shows the search open with its query when the side card mounts again', async () => {
    await mount();
    await typeQuery('sprint');
    app.unmount();
    root.remove();
    await mountCard({ state: 'ready', sheet: false });
    await settle();
    expect(root.querySelector('.search-header[data-open]')).not.toBeNull();
    expect(field().value).toBe('sprint');
    expect(heads().map((h) => h.dataset.epic)).toEqual(['E-1']);
  });

  it('opens its search when a request waits as the sheet card mounts', async () => {
    await mount({ sheet: true });
    app.unmount();
    root.remove();
    const { usePlanningEpicsSearch } = await import('@/composables/usePlanningEpicsSearch.js');
    const { usePlanningEpicsSheetState } = await import('@/composables/usePlanningEpicsSheetState.js');
    usePlanningEpicsSheetState().wide.value = false;
    usePlanningEpicsSearch().canSearch.value = true;
    usePlanningEpicsSearch().request();
    await mountCard({ state: 'ready', sheet: true });
    await settle();
    expect(document.activeElement).toBe(field());
  });

  it('reports whether the side card can search', async () => {
    const availability = async () => {
      const { usePlanningEpicsSearch } = await import('@/composables/usePlanningEpicsSearch.js');
      return usePlanningEpicsSearch().canSearch.value;
    };
    await mount();
    expect(await availability()).toBe(true);
    app.unmount();
    root.remove();
    await mount({ state: 'loading' });
    expect(await availability()).toBe(false);
    app.unmount();
    root.remove();
    await mount({ all: [] });
    expect(await availability()).toBe(false);
  });

  it('says the side card cannot search once it unmounts', async () => {
    await mount();
    const { usePlanningEpicsSearch } = await import('@/composables/usePlanningEpicsSearch.js');
    expect(usePlanningEpicsSearch().canSearch.value).toBe(true);
    app.unmount();
    expect(usePlanningEpicsSearch().canSearch.value).toBe(false);
  });

  it('shows a viewer the search button, and the title and count on closing', async () => {
    await mount({ canWrite: false });
    expect(searchButton()).not.toBeNull();
    searchButton().click();
    await settle();
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(root.querySelector('.search-header[data-open]')).toBeNull());
    expect(squash(root.querySelector('.planning-epics-header'))).toContain('Epics');
    expect(root.querySelector('[data-epics-count]').textContent).toBe('5');
  });

  it('shows the New epic button for a writer', async () => {
    await mount();
    expect(plus().getAttribute('title')).toBe('New epic');
    expect(plus().getAttribute('aria-keyshortcuts')).toBe('Shift+N');
    const count = root.querySelector('[data-epics-count]');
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
    expect(root.querySelector('[data-epics-count]').textContent).toBe('5');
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
    expect(root.querySelector('[data-epics-count]')).toBeNull();
    expect(plus()).toBeNull();
  });

  it('draws no count when the load failed', async () => {
    await mount({ state: 'error' });
    expect(root.querySelector('[data-epics-count]')).toBeNull();
    expect(plus()).toBeNull();
  });

  it('reads points with their unit', async () => {
    await mount({ all: [...tickets(), task('T-8', { parent: 'E-3', points: 1, sprint: undefined, rank: 8 })] });
    expect(squash(root.querySelector('[data-epic-item="E-3"]'))).toContain('0 of 1 ticket done, 0 of 1 point');
    expect(squash(root.querySelector('[data-epic-item="E-3"]'))).not.toContain('1 points');
  });
});
