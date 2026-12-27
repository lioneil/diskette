// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import autofocus from '@/directives/autofocus.js';

const planning = vi.hoisted(() => ({ state: 'loading' }));
const route = vi.hoisted(() => ({ open: () => {} }));
vi.mock('@/composables/usePlanning.js', () => ({
  usePlanning: () => ({ state: ref(planning.state), reload: () => {} }),
}));
vi.mock('@/composables/useTicketRoute.js', () => ({
  useTicketRoute: () => ({ code: ref(''), close: () => {}, open: route.open }),
}));

const newTicketIn = vi.hoisted(() => vi.fn());
const newEpic = vi.hoisted(() => vi.fn());
vi.mock('@/composables/usePlanningNewTicket.js', () => ({
  usePlanningNewTicket: () => ({ newTicketIn, newEpic }),
}));

let app;
let root;
let main;
let overlays;
let observers;

// The first import of the page's module graph is slow; doing it once here keeps it out of the first test's timeout.
beforeAll(async () => {
  await import('@/components/planning/PlanningMainWindow.vue');
}, 20000);

// Mounts a fresh page on a board the user can write to, with the board's modules freshly loaded.
async function mount({ canWrite = true, tickets = [], sprints = null, phone = false, text = '' } = {}) {
  vi.resetModules();
  localStorage.clear();
  window.matchMedia = (query) => ({
    matches: phone && query === '(max-width: 760px)',
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  observers = [];
  globalThis.ResizeObserver = class {
    constructor(callback) {
      observers.push(callback);
    }

    observe() {}

    disconnect() {}
  };
  main = document.createElement('div');
  main.id = 'main';
  overlays = document.createElement('div');
  overlays.id = 'overlays';
  document.body.append(main, overlays);
  route.open = vi.fn();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: canWrite,
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }],
    team: [],
  };
  if (sprints) {
    const { useSprints } = await import('@/composables/useSprints.js');
    useSprints().sprints.value = sprints;
    useSprints().isLoaded.value = true;
  } else if (tickets.length) {
    const { useSprints } = await import('@/composables/useSprints.js');
    const { useBoard } = await import('@/composables/useBoard.js');
    useSprints().sprints.value = [{ code: 'SPRINT-0003', name: 'Checkout', state: 'active' }];
    useSprints().isLoaded.value = true;
    useBoard().tickets.value = tickets;
  }
  if (text) {
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    usePlanningFilter().text.value = text;
  }
  const PlanningMainWindow = (await import('@/components/planning/PlanningMainWindow.vue')).default;
  root = document.createElement('div');
  main.append(root);
  app = createApp({ render: () => h(PlanningMainWindow) });
  app.directive('autofocus', autofocus);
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
    main?.remove();
    overlays?.remove();
  });

  it('is named Plan a sprint and names its key', async () => {
    await mount();
    const button = root.querySelector('.planning-header-plan');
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

const searchButton = () => root.querySelector('button[aria-label="Filter by code or title"]');
const searchField = () => root.querySelector('input[aria-label="Filter by code or title"]');

const buttonNamed = (name) => [...root.querySelectorAll('button')].find((b) => accessibleName(b).startsWith(name));

describe('PlanningMainWindow filter and sort', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    main?.remove();
    overlays?.remove();
    planning.state = 'loading';
  });

  it('shows no message above the groups when nothing matches', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001', { labels: ['ui'] })] });
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    usePlanningView().filters.label = ['nothing-has-this'];
    usePlanningFilter().text.value = 'zzz';
    await nextTick();
    expect(root.textContent).not.toContain('No ticket in a sprint or the backlog matches the search and filters.');
    expect(buttonNamed('Clear filters')).toBeUndefined();
    expect(root.textContent).toContain('No tickets match');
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

  for (const [state, title] of [
    ['empty', 'keeps the header controls, disabled, while there are no sprints'],
    ['error', 'keeps the header controls, disabled, when the page cannot load'],
  ]) {
    it(title, async () => {
      planning.state = state;
      await mount();
      expect(root.querySelector('button[aria-label="Filter by code or title"]')).toBeNull();
      for (const name of ['Type', 'Priority', 'Assignee', 'Label', 'Column', 'Epic']) {
        const button = buttonNamed(name);
        expect(button, name).toBeTruthy();
        expect(button.disabled, name).toBe(true);
      }
      expect(root.querySelector('button[aria-label^="Sort by"]').disabled).toBe(true);
      expect(root.querySelector('[data-epics-button]').disabled).toBe(state === 'error');
      expect(buttonNamed('Plan a sprint').disabled).toBe(false);
    });

    it(`disables Clear, kept from a stored filter, in the ${state} state`, async () => {
      planning.state = state;
      await mount();
      const { usePlanningView } = await import('@/composables/usePlanningView.js');
      usePlanningView().filters.type = ['task'];
      await nextTick();
      const clear = buttonNamed('Clear');
      expect(clear).toBeTruthy();
      expect(clear.disabled).toBe(true);
    });

    it(`keeps the phone's Filter and sort button, disabled, in the ${state} state`, async () => {
      planning.state = state;
      await mount({ phone: true });
      const button = buttonNamed('Filter and sort');
      expect(button).toBeTruthy();
      expect(button.disabled).toBe(true);
    });
  }

  it('enables the header controls on a ready page', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001')] });
    for (const name of ['Type', 'Priority', 'Assignee', 'Label', 'Column', 'Epic'])
      expect(buttonNamed(name).disabled, name).toBe(false);
    expect(root.querySelector('button[aria-label^="Sort by"]').disabled).toBe(false);
    expect(root.querySelector('[data-epics-button]').disabled).toBe(false);
  });

  it('shows a search button titled with its key once the page is ready', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001')] });
    expect(searchButton()).not.toBeNull();
    expect(searchButton().title).toBe('Filter by code or title (/)');
    expect(searchField()).toBeNull();
  });

  it('opens the filter field with focus from the button, and narrows the groups as text is typed', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001', { title: 'Cart totals' }), ticket('PLN-0002', { title: 'Coupons' })] });
    searchButton().click();
    await nextTick();
    await nextTick();
    const field = searchField();
    expect(field).not.toBeNull();
    expect(document.activeElement).toBe(field);
    field.value = 'cart';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(root.querySelector('[data-code="PLN-0001"]')).not.toBeNull();
    expect(root.querySelector('[data-code="PLN-0002"]')).toBeNull();
  });

  it('closes the field on Escape and puts focus on the button', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001')] });
    searchButton().click();
    await nextTick();
    await nextTick();
    searchField().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await vi.waitFor(() => expect(searchField()).toBeNull());
    expect(document.activeElement).toBe(searchButton());
  });

  it('shows the field open with its text when the page mounts with a filter text set', async () => {
    planning.state = 'ready';
    await mount({ text: 'cart', tickets: [ticket('PLN-0001', { title: 'Cart totals' })] });
    expect(searchField()).not.toBeNull();
    expect(searchField().value).toBe('cart');
  });

  it('enables the phone Filter and sort button on a ready page', async () => {
    planning.state = 'ready';
    await mount({ phone: true, tickets: [ticket('PLN-0001')] });
    expect(buttonNamed('Filter and sort').disabled).toBe(false);
  });

  it('enables the filter menus and the sort while the page loads, with no search button', async () => {
    planning.state = 'loading';
    await mount();
    expect(searchButton()).toBeNull();
    for (const name of ['Type', 'Priority', 'Assignee', 'Label', 'Column', 'Epic'])
      expect(buttonNamed(name).disabled, name).toBe(false);
    expect(root.querySelector('button[aria-label^="Sort by"]').disabled).toBe(false);
  });

  it('draws one Epic button after Column, and a pick narrows the rows', async () => {
    planning.state = 'ready';
    await mount({
      tickets: [
        { code: 'E-1', title: 'Checkout', column: 'todo', type: 'epic', rank: 1 },
        ticket('PLN-0001', { parent: 'E-1', rank: 2 }),
        ticket('PLN-0002', { rank: 3 }),
      ],
    });
    const names = [...root.querySelectorAll('.planning-toolbar-filters button')].map((b) => accessibleName(b));
    expect(names).toEqual(['Type', 'Priority', 'Assignee', 'Label', 'Due', 'Column', 'Epic']);
    buttonNamed('Epic').click();
    await nextTick();
    await nextTick();
    const rows = [...document.body.querySelectorAll('[role="menuitemcheckbox"]')].map((r) => r.textContent.trim());
    expect(rows).toEqual(['Select all', 'No epic', 'E-1 Checkout']);
    expect(document.body.querySelector('input[aria-label="Search epics"]')).not.toBeNull();
    [...document.body.querySelectorAll('[role="menuitemcheckbox"]')].find((r) => r.textContent.includes('E-1')).click();
    await nextTick();
    expect(root.querySelector('[data-code="PLN-0001"]')).not.toBeNull();
    expect(root.querySelector('[data-code="PLN-0002"]')).toBeNull();
    document.body.innerHTML = '';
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

const epicTickets = () => [
  { code: 'E-1', title: 'Checkout', column: 'todo', type: 'epic', rank: 1 },
  ticket('PLN-0001', { parent: 'E-1', rank: 1 }),
];

const sheet = () => document.querySelector('[role="dialog"][aria-label="Epics"]');
const epicsButton = () => root.querySelector('[data-epics-button]');
const resize = (width) => observers.forEach((callback) => callback([{ contentBoxSize: [{ inlineSize: width }] }]));
const press = (target, key) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

describe('PlanningMainWindow Epics card', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    main?.remove();
    overlays?.remove();
    planning.state = 'loading';
    newEpic.mockReset();
  });

  it('shows the Epics card beside the groups', async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    const side = root.querySelector('.planning-main-window-side');
    const column = root.querySelector('.planning-main-window-column');
    expect(side.querySelector('aside[aria-label="Epics"]')).not.toBeNull();
    expect(side.querySelector('[data-epic="E-1"]')).not.toBeNull();
    expect(column.querySelector('[data-code="PLN-0001"]')).not.toBeNull();
    expect(column.querySelector('aside[aria-label="Epics"]')).toBeNull();
  });

  it('shows the card in the empty state too', async () => {
    planning.state = 'empty';
    await mount({ tickets: epicTickets() });
    expect(root.querySelector('.planning-main-window-side [data-epic="E-1"]')).not.toBeNull();
    expect(epicsButton()).not.toBeNull();
  });

  it("shows the card's loading state while the page loads", async () => {
    await mount();
    expect(root.querySelector('.planning-main-window-side aside[aria-busy="true"]')).not.toBeNull();
  });

  it('opens the sheet from the Epics button and closes it with Escape, the scrim and the close button', async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    const closers = [
      () => press(sheet(), 'Escape'),
      () => overlays.querySelector('.scrim').click(),
      () => sheet().querySelector('[data-epics-close]').click(),
    ];
    for (const close of closers) {
      epicsButton().click();
      await nextTick();
      expect(sheet()).not.toBeNull();
      expect(epicsButton().getAttribute('aria-expanded')).toBe('true');
      close();
      await vi.waitFor(() => expect(sheet()).toBeNull());
      expect(document.activeElement).toBe(epicsButton());
    }
  });

  it('makes the page inert while the sheet is open', async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    const page = root.querySelector('.planning-main-window');
    expect(page.hasAttribute('inert')).toBe(false);
    epicsButton().click();
    await nextTick();
    expect(page.hasAttribute('inert')).toBe(true);
    expect(page.contains(sheet())).toBe(false);
    sheet().querySelector('[data-epics-close]').click();
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(page.hasAttribute('inert')).toBe(false);
  });

  it('leaves the page header closed when "/" is pressed on an epic in the open sheet', async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    epicsButton().click();
    await nextTick();
    sheet()
      .querySelector('[data-epic="E-1"]')
      .dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    await nextTick();
    await nextTick();
    expect(root.querySelector('[data-planning-search]').hasAttribute('data-open')).toBe(false);
  });

  it("moves focus to the page header's field when the sheet closes and the Epics button cannot take it", async () => {
    planning.state = 'ready';
    await mount({ text: 'cart', tickets: epicTickets() });
    // A real browser cannot focus the button while the open header hides it; happy-dom has no visibility.
    epicsButton().focus = () => {};
    epicsButton().click();
    await nextTick();
    sheet().querySelector('[data-epics-close]').click();
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(document.activeElement).toBe(searchField());
  });

  it('puts focus on the close button when the sheet opens', async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    epicsButton().click();
    await vi.waitFor(() => expect(document.activeElement).toBe(sheet().querySelector('[data-epics-close]')));
  });

  it('closes the sheet on Escape', async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    epicsButton().click();
    await nextTick();
    press(sheet().querySelector('[data-epic="E-1"]'), 'Escape');
    await vi.waitFor(() => expect(sheet()).toBeNull());
  });

  it("closes the sheet and opens the drawer when an epic's button is pressed", async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    epicsButton().click();
    await nextTick();
    sheet().querySelector('[data-epic="E-1"]').click();
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(route.open).toHaveBeenCalledWith('E-1');
  });

  it('shows the New epic button in the sheet before its close button', async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    epicsButton().click();
    await nextTick();
    const add = sheet().querySelector('button[aria-label="New epic"]');
    const close = sheet().querySelector('[data-epics-close]');
    expect(add).not.toBeNull();
    expect(add.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("closes the sheet and opens New epic with focus on the Epics button when the sheet's + is pressed", async () => {
    planning.state = 'ready';
    let focused;
    newEpic.mockImplementation(() => {
      focused = document.activeElement;
    });
    await mount({ tickets: epicTickets() });
    epicsButton().click();
    await nextTick();
    sheet().querySelector('button[aria-label="New epic"]').click();
    await vi.waitFor(() => expect(newEpic).toHaveBeenCalledTimes(1));
    expect(sheet()).toBeNull();
    expect(focused).toBe(epicsButton());
    expect(document.activeElement).toBe(epicsButton());
  });

  it('closes the sheet when the area grows wide', async () => {
    planning.state = 'ready';
    await mount({ tickets: epicTickets() });
    resize(900);
    epicsButton().click();
    await nextTick();
    expect(sheet()).not.toBeNull();
    resize(1100);
    await vi.waitFor(() => expect(sheet()).toBeNull());
  });

  it('lets a read-only viewer open epics and shows no + button anywhere', async () => {
    planning.state = 'ready';
    await mount({ canWrite: false, tickets: epicTickets() });
    const side = root.querySelector('.planning-main-window-side');
    side.querySelector('[data-epic="E-1"]').click();
    expect(route.open).toHaveBeenCalledWith('E-1');
    expect(side.querySelector('button[aria-label="New epic"]')).toBeNull();
    expect(root.querySelector('button[aria-label^="New ticket"]')).toBeNull();
    epicsButton().click();
    await nextTick();
    expect(sheet().querySelector('button[aria-label="New epic"]')).toBeNull();
    expect(root.querySelector('.planning-header-plan')).toBeNull();
  });
});

const sprintsToShow = [
  { code: 'SPRINT-0002', name: 'Beta', state: 'active' },
  { code: 'SPRINT-0003', name: 'Gamma', state: 'planned' },
  { code: 'SPRINT-0001', name: 'Alpha', state: 'closed' },
];
const plus = (name) => root.querySelector(`button[aria-label="${name}"]`);

describe('PlanningMainWindow New ticket button on the cards', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    main?.remove();
    overlays?.remove();
    planning.state = 'loading';
    newTicketIn.mockClear();
  });

  it('shows a + on the active and the planned sprint and the Backlog', async () => {
    planning.state = 'ready';
    await mount({ sprints: sprintsToShow });
    for (const name of ['New ticket in Beta', 'New ticket in Gamma', 'New ticket in the Backlog']) {
      expect(plus(name).getAttribute('title')).toBe('New ticket');
    }
  });

  it("puts the sprint's + after Start or Complete and before the more button", async () => {
    planning.state = 'ready';
    await mount({ sprints: sprintsToShow });
    const actions = plus('New ticket in Beta').closest('.planning-group-header-actions');
    const names = [...actions.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') ?? accessibleName(b));
    expect(names).toEqual(['Complete', 'New ticket in Beta', 'Actions for SPRINT-0002']);
  });

  it('shows no + on a closed sprint', async () => {
    planning.state = 'ready';
    await mount({ sprints: sprintsToShow });
    expect(plus('New ticket in Alpha')).toBeNull();
    const closed = root.querySelector('[data-group="SPRINT-0001"]');
    expect(closed === null || closed.querySelector('button[aria-label^="New ticket in"]') === null).toBe(true);
  });

  it('shows no + for a viewer', async () => {
    planning.state = 'ready';
    await mount({ canWrite: false, sprints: sprintsToShow });
    expect(root.querySelector('button[aria-label^="New ticket in"]')).toBeNull();
  });

  it("passes the sprint's code to newTicketIn", async () => {
    planning.state = 'ready';
    await mount({ sprints: sprintsToShow });
    plus('New ticket in Beta').click();
    expect(newTicketIn).toHaveBeenCalledWith('SPRINT-0002');
  });

  it('passes an empty code for the Backlog', async () => {
    planning.state = 'ready';
    await mount({ sprints: sprintsToShow });
    plus('New ticket in the Backlog').click();
    expect(newTicketIn).toHaveBeenCalledWith('');
  });

  it('keeps the + in the header at a phone width while Start moves to the body', async () => {
    planning.state = 'ready';
    await mount({ phone: true, sprints: sprintsToShow });
    const gamma = root.querySelector('[data-group="SPRINT-0003"]');
    expect(
      gamma.querySelector('.planning-group-header-actions button[aria-label="New ticket in Gamma"]'),
    ).not.toBeNull();
    const start = [...gamma.querySelectorAll('button')].find((b) => accessibleName(b).startsWith('Start'));
    expect(start.closest('.planning-group-header-actions')).toBeNull();
  });
});

describe('PlanningMainWindow selection', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    main?.remove();
    overlays?.remove();
  });

  it('clears the selection when the page unmounts', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001'), ticket('PLN-0002')] });
    const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
    const selection = usePlanningSelection();
    selection.toggle('PLN-0001');
    expect(selection.count.value).toBe(1);
    app.unmount();
    expect(selection.count.value).toBe(0);
  });

  it('runs the page keys and the selection keys on one key press', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001'), ticket('PLN-0002')] });
    const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
    const first = root.querySelector('[data-row="PLN-0001"]');
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(root.querySelector('[data-row="PLN-0002"]'));
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }));
    expect(usePlanningSelection().selected.value).toEqual(['PLN-0002']);
  });

  it('shows the selection bar once a row is selected', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001'), ticket('PLN-0002')] });
    const bar = () => document.body.querySelector('[role="toolbar"][aria-label="Selected tickets"]');
    expect(bar()).toBeNull();
    const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
    usePlanningSelection().toggle('PLN-0001');
    await nextTick();
    expect(bar().textContent).toContain('1 selected');
  });

  it('makes room under the last row for the bar only while rows are selected', async () => {
    planning.state = 'ready';
    await mount({ tickets: [ticket('PLN-0001'), ticket('PLN-0002')] });
    const page = () => root.querySelector('.planning-main-window-page');
    expect(page().classList.contains('planning-main-window-page-selecting')).toBe(false);
    const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
    usePlanningSelection().toggle('PLN-0001');
    await nextTick();
    expect(page().classList.contains('planning-main-window-page-selecting')).toBe(true);
    usePlanningSelection().clear();
    await nextTick();
    expect(page().classList.contains('planning-main-window-page-selecting')).toBe(false);
  });
});
