// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const tickets = vi.hoisted(() => ({ state: 'loading', reload: vi.fn() }));
const route = vi.hoisted(() => ({ code: null, open: () => {}, close: () => {} }));
const newTicket = vi.hoisted(() => vi.fn());
const archive = vi.hoisted(() => ({ list: () => Promise.reject(new Error('archive down')) }));
const address = await vi.hoisted(async () => {
  const { reactive: makeReactive } = await import('vue');
  const route = makeReactive({ path: '/tickets', query: {} });
  // A replace moves the address, as the router does.
  const replace = vi.fn(({ query }) => {
    route.query = query;
  });
  return { route, replace };
});
vi.mock('vue-router', () => ({ useRoute: () => address.route, useRouter: () => ({ replace: address.replace }) }));

vi.mock('@/composables/useTickets.js', () => ({
  useTickets: () => ({
    state: ref(tickets.state),
    canFilter: ref(tickets.state !== 'empty' && tickets.state !== 'error'),
    reload: tickets.reload,
  }),
}));
vi.mock('@/composables/useTicketRoute.js', () => ({
  useTicketRoute: () => ({ code: route.code, open: route.open, close: route.close }),
}));
vi.mock('@/composables/useNewTicketModal.js', () => ({
  useNewTicketModal: () => ({ open: newTicket }),
}));
vi.mock('@/api/tickets.js', () => ({ listTickets: (...args) => archive.list(...args) }));
vi.mock('@/components/ticket/ItemDetail.vue', async () => {
  const { defineComponent: define, h: render } = await import('vue');
  return {
    default: define({
      props: { code: { type: String, required: true } },
      setup: (props) => () => render('aside', { 'data-item-detail': props.code }),
    }),
  };
});

let app;
let root;
let main;
let overlays;

// The first import of the page's module graph is slow; doing it once here keeps it out of the first test's timeout.
beforeAll(async () => {
  await import('@/components/tickets/TicketsMainWindow.vue');
}, 20000);

const ticket = (code, extra = {}) => ({
  code,
  title: `Ticket ${code}`,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  updated: '2026-11-20T10:00:00Z',
  ...extra,
});

// Mounts a fresh page with the board's modules freshly loaded.
async function mount({ canWrite = true, list = [], code = '', sprints, phone = false } = {}) {
  vi.resetModules();
  localStorage.clear();
  window.matchMedia = (query) => ({
    matches: phone && query === '(max-width: 760px)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  globalThis.ResizeObserver = class {
    observe() {}

    disconnect() {}
  };
  main = document.createElement('div');
  overlays = document.createElement('div');
  overlays.id = 'overlays';
  document.body.append(main, overlays);
  route.code = ref(code);
  route.open = vi.fn();
  route.close = vi.fn();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = {
    dir: '/work/a',
    can_write: canWrite,
    ...(sprints === undefined ? {} : { sprints }),
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }],
    team: [],
  };
  const { useBoard } = await import('@/composables/useBoard.js');
  useBoard().tickets.value = list;
  const TicketsMainWindow = (await import('@/components/tickets/TicketsMainWindow.vue')).default;
  root = document.createElement('div');
  main.append(root);
  app = createApp(defineComponent({ render: () => h(TicketsMainWindow) }));
  app.mount(root);
  await nextTick();
}

const buttonNamed = (name) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === name);
const headerText = () => [...root.querySelectorAll('thead th')].map((th) => th.textContent).join(' ');
const bodyRows = () => [...root.querySelectorAll('tbody > tr')];
const headerButton = () => root.querySelector('.page-header button[aria-label="New ticket"]');

describe('TicketsMainWindow', () => {
  afterEach(() => {
    newTicket.mockReset();
    app?.unmount();
    root?.remove();
    main?.remove();
    overlays?.remove();
    tickets.state = 'loading';
    tickets.reload = vi.fn();
    archive.list = () => Promise.reject(new Error('archive down'));
    address.route.query = {};
    address.replace.mockClear();
  });

  it('shows skeleton rows while loading', async () => {
    tickets.state = 'loading';
    await mount();
    expect(bodyRows()).toHaveLength(8);
    expect(root.querySelectorAll('tbody .skeleton-lines-line')).toHaveLength(8 * 10);
    expect(root.querySelector('.empty-state')).toBeNull();
  });

  it('has no Sprint column while sprints are off', async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1')], sprints: false });
    expect(headerText()).not.toContain('Sprint');
  });

  it('has the Sprint column while sprints are on', async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1')], sprints: true });
    expect(headerText()).toContain('Sprint');
  });

  it('loads when it mounts', async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1')] });
    expect(tickets.reload).toHaveBeenCalledTimes(1);
  });

  it('shows the error state with Retry, which loads again', async () => {
    tickets.state = 'error';
    await mount();
    const alert = root.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Cannot load the tickets.');
    expect(root.querySelector('table')).toBeNull();
    expect(tickets.reload).toHaveBeenCalledTimes(1);
    tickets.reload.mockClear();
    buttonNamed('Retry').click();
    expect(tickets.reload).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state with New ticket for a writer', async () => {
    tickets.state = 'empty';
    await mount({ canWrite: true });
    expect(root.querySelector('.empty-state').textContent).toContain('No tickets yet.');
    buttonNamed('New ticket').click();
    expect(newTicket).toHaveBeenCalledWith('');
  });

  it('shows the diskette new command and no button for a reader', async () => {
    tickets.state = 'empty';
    await mount({ canWrite: false });
    const state = root.querySelector('.empty-state');
    expect(state.textContent).toContain('No tickets yet. Create one with');
    expect(state.querySelector('code').textContent.trim()).toBe('diskette new');
    expect(state.querySelector('button')).toBeNull();
  });

  it('shows the archived banner with Retry and keeps the table', async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1')] });
    const { useTicketsView } = await import('@/composables/useTicketsView.js');
    useTicketsView().archived.value = true;
    await vi.waitFor(() => expect(root.textContent).toContain('Cannot load the archived tickets.'));
    expect(bodyRows()).toHaveLength(1);
    const calls = vi.fn(() => Promise.resolve([]));
    archive.list = calls;
    buttonNamed('Retry').click();
    expect(calls).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(root.textContent).not.toContain('Cannot load the archived tickets.'));
  });

  it('pages the Tickets table', async () => {
    tickets.state = 'ready';
    await mount({ list: Array.from({ length: 60 }, (_, i) => ticket(`T-${i + 1}`)) });
    expect(bodyRows()).toHaveLength(50);
    expect(root.textContent).toContain('1 to 50 of 60');
    root.querySelector('[aria-label="Next page"]').click();
    expect(address.replace).toHaveBeenCalledWith(expect.objectContaining({ query: { page: '2' } }));
  });

  it("opens the drawer for the address's ticket", async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1')], code: 'T-1' });
    expect(overlays.querySelector('[data-item-detail]').getAttribute('data-item-detail')).toBe('T-1');
    bodyRows()[0].click();
    expect(route.open).toHaveBeenCalledWith('T-1');
  });

  it("focuses the closed ticket's row, or the first shown row when it left", async () => {
    tickets.state = 'ready';
    // The default sort shows the newest first, so the shown order differs from the arrival order.
    await mount({ list: [ticket('T-1', { updated: '2026-11-19T10:00:00Z' }), ticket('T-2')], code: 'T-1' });
    route.code.value = '';
    await vi.waitFor(() => expect(document.activeElement).toBe(bodyRows()[1]));
    document.activeElement.blur();
    route.code.value = 'T-9';
    await nextTick();
    route.code.value = '';
    await vi.waitFor(() => expect(document.activeElement).toBe(bodyRows()[0]));
    expect(document.activeElement.textContent).toContain('Ticket T-2');
  });

  it('clears the sort on a third press of a heading, and keeps it cleared after a reload', async () => {
    tickets.state = 'ready';
    const list = [ticket('T-1', { updated: '2026-11-19T10:00:00Z' }), ticket('T-2')];
    await mount({ list });
    const arrival = () => bodyRows().map((tr) => tr.textContent.includes('T-1'));
    const heading = () => [...root.querySelectorAll('thead th')].find((th) => th.textContent.includes('Title'));
    const press = async () => {
      heading().querySelector('button').click();
      await nextTick();
      await nextTick();
    };
    await press();
    expect(heading().getAttribute('aria-sort')).toBe('ascending');
    await press();
    expect(heading().getAttribute('aria-sort')).toBe('descending');
    await press();
    expect(root.querySelectorAll('thead [aria-sort]')).toHaveLength(0);
    expect(arrival()).toEqual([true, false]);
    expect(root.querySelectorAll('thead .table-sort-button-sorted')).toHaveLength(0);
    expect(root.querySelectorAll('thead .table-sort-button')).toHaveLength(10);
    expect(JSON.parse(localStorage.getItem('diskette.tickets.view')).sortBy).toEqual([]);
  });

  it('names the points of an estimated ticket to assistive technology at every width', async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1', { points: 3 })] });
    const cell = bodyRows()[0].querySelectorAll('td')[8];
    expect(cell.querySelector('.visually-hidden').textContent).toBe('3 points');
  });

  it('shows 0 in the Points cell of a ticket with no points left', async () => {
    tickets.state = 'ready';
    await mount({ list: [ticket('T-1', { points: 0 }), ticket('T-2')] });
    const cells = bodyRows().map((tr) => tr.querySelectorAll('td')[8]);
    expect(cells[0].querySelector('.badge').textContent).toBe('0');
    expect(cells[1].querySelector('.badge')).toBeNull();
  });

  it('keeps the Show archived switch enabled and the menus disabled with nothing listed or on an error', async () => {
    for (const state of ['empty', 'error']) {
      tickets.state = state;
      await mount();
      const archived = [...document.querySelectorAll('[role="switch"]')].find((el) =>
        el.closest('label')?.textContent.includes('Show archived'),
      );
      expect(archived.disabled, state).toBe(false);
      expect(document.querySelector('.filter-popover-button').disabled, state).toBe(true);
      app.unmount();
      root.remove();
      main.remove();
      overlays.remove();
    }
  });

  describe('the New ticket button in the header', () => {
    it('shows New ticket in the header for a writer, after the filter toolbar', async () => {
      tickets.state = 'ready';
      await mount({ list: [ticket('T-1')] });
      const button = headerButton();
      expect(button).not.toBeNull();
      expect(button.textContent.trim()).toBe('New ticket');
      expect(root.querySelector('.tickets-toolbar').compareDocumentPosition(button)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
      expect(button.getAttribute('title')).toBe('New ticket (c)');
      expect(button.getAttribute('aria-keyshortcuts')).toBe('C');
      button.click();
      expect(newTicket).toHaveBeenCalledTimes(1);
      expect(newTicket).toHaveBeenCalledWith('');
    });

    it('leaves the header button out for a reader', async () => {
      tickets.state = 'ready';
      await mount({ canWrite: false, list: [ticket('T-1')] });
      expect(headerButton()).toBeNull();
    });

    it('leaves the header button out while loading, on an error and when empty', async () => {
      for (const state of ['loading', 'error', 'empty']) {
        tickets.state = state;
        await mount();
        expect(headerButton(), state).toBeNull();
        if (state === 'empty') {
          const buttons = [...root.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'New ticket');
          expect(buttons).toHaveLength(1);
          expect(buttons[0].closest('.empty-state')).not.toBeNull();
        }
        app.unmount();
        root.remove();
        main.remove();
        overlays.remove();
      }
    });

    it('shows an icon with the same name at phone width', async () => {
      tickets.state = 'ready';
      await mount({ list: [ticket('T-1')], phone: true });
      const button = headerButton();
      expect(button.textContent.trim()).toBe('');
      expect(button.getAttribute('aria-label')).toBe('New ticket');
      expect(button.classList.contains('button-icon')).toBe(true);
      app.unmount();
      root.remove();
      main.remove();
      overlays.remove();
      await mount({ list: [ticket('T-1')], phone: false });
      expect(headerButton().classList.contains('button-icon')).toBe(false);
    });

    it('returns focus to the button when the modal closes', async () => {
      tickets.state = 'ready';
      await mount({ list: [ticket('T-1')] });
      const overlay = (await import('@/composables/useOverlay.js')).useOverlay();
      newTicket.mockImplementation(() => overlay.open('new-ticket'));
      const button = headerButton();
      button.focus();
      button.click();
      expect(overlay.active.value).toBe('new-ticket');
      document.body.focus();
      overlay.close();
      await nextTick();
      expect(document.activeElement).toBe(button);
    });
  });

  describe('the header and the table', () => {
    const bug = ticket('T-1', { type: 'bug', priority: 'Low' });
    const task = ticket('T-2', { type: 'task', priority: 'Critical' });
    const codes = () => bodyRows().map((tr) => tr.querySelectorAll('td')[0].textContent.trim());
    const settle = async () => {
      await nextTick();
      await nextTick();
    };
    // Opens a filter menu from its button and returns the row of one of its values.
    async function menuRow(menu, value) {
      [...root.querySelectorAll('.filter-popover-button')].find((b) => b.textContent.includes(menu)).click();
      await settle();
      return [...document.body.querySelectorAll('[role^="menuitem"]')].find((r) => r.textContent.includes(value));
    }

    it('shows no count in the header, at rest or while filtering', async () => {
      tickets.state = 'ready';
      await mount({ list: [bug, task] });
      const header = () => root.querySelector('.page-header').textContent;
      expect(header()).not.toMatch(/\d+ tickets?/);
      (await menuRow('Type', 'Bug')).click();
      await settle();
      expect(codes()).toHaveLength(1);
      expect(header()).not.toMatch(/\d+ (of \d+ )?tickets?/);
    });

    it('narrows the rows to a menu choice, and Clear brings them back', async () => {
      tickets.state = 'ready';
      await mount({ list: [bug, task] });
      expect(buttonNamed('Clear')).toBeUndefined();
      (await menuRow('Type', 'Bug')).click();
      await settle();
      expect(codes()).toEqual(['T-1']);
      buttonNamed('Clear').click();
      await settle();
      expect(codes().sort()).toEqual(['T-1', 'T-2']);
      expect(buttonNamed('Clear')).toBeUndefined();
    });

    describe('the Epic menu', () => {
      const epic = ticket('E-1', { type: 'epic', title: 'Checkout' });
      const child = ticket('T-3', { parent: 'E-1' });
      const loose = ticket('T-4');
      const buttonTexts = () =>
        [...root.querySelectorAll('.tickets-toolbar-filters .filter-popover-button')].map((b) =>
          b.textContent.trim().replace(/\s+/g, ' '),
        );

      it('draws the Epic menu after Column', async () => {
        tickets.state = 'ready';
        await mount({ list: [epic, child, loose], sprints: false });
        expect(buttonTexts()).toEqual(['Type', 'Priority', 'Assignee', 'Label', 'Due', 'Column', 'Epic']);
      });

      it('disables the Epic button while no ticket is listed', async () => {
        for (const state of ['empty', 'error']) {
          tickets.state = state;
          await mount();
          const button = [...root.querySelectorAll('.filter-popover-button')].find((b) =>
            b.textContent.includes('Epic'),
          );
          expect(button.disabled, state).toBe(true);
          app.unmount();
          root.remove();
          main.remove();
          overlays.remove();
        }
      });

      it("narrows the table to a chosen epic's tickets", async () => {
        tickets.state = 'ready';
        await mount({ list: [epic, child, loose] });
        expect(codes().sort()).toEqual(['E-1', 'T-3', 'T-4']);
        (await menuRow('Epic', 'E-1 Checkout')).click();
        await settle();
        expect(codes()).toEqual(['T-3']);
      });
    });

    it('lists the archived tickets when the switch turns on', async () => {
      tickets.state = 'ready';
      await mount({ list: [bug] });
      archive.list = vi.fn(() => Promise.resolve([bug, ticket('T-9', { column: 'archived' })]));
      root.querySelector('[role="switch"]').click();
      await vi.waitFor(() => expect(codes().sort()).toEqual(['T-1', 'T-9']));
      expect(archive.list).toHaveBeenCalledWith('', true);
    });

    describe('the page of the table', () => {
      const many = Array.from({ length: 150 }, (_, i) => ticket(`T-${i + 1}`));
      // Mounts the page on page 3 of the address and clears the replace calls the mount made.
      async function onPageThree() {
        tickets.state = 'ready';
        address.route.query = { page: '3' };
        await mount({ list: many });
        expect(root.textContent).toContain('101 to 150 of 150');
        address.replace.mockClear();
      }
      const withoutPage = () => expect(address.replace).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));

      it('returns to page 1 when the search text changes', async () => {
        await onPageThree();
        const { useTicketsView } = await import('@/composables/useTicketsView.js');
        useTicketsView().text.value = 'T-1';
        await settle();
        withoutPage();
      });

      it('returns to page 1 when a filter changes', async () => {
        await onPageThree();
        const { useTicketsView } = await import('@/composables/useTicketsView.js');
        useTicketsView().filters.type = ['task'];
        await settle();
        withoutPage();
      });

      it('returns to page 1 when Show archived changes', async () => {
        await onPageThree();
        archive.list = vi.fn(() => Promise.resolve(many));
        root.querySelector('[role="switch"]').click();
        await settle();
        withoutPage();
      });

      it('draws skeleton rows and no footer while the first archived list loads', async () => {
        tickets.state = 'ready';
        await mount({ list: many });
        archive.list = vi.fn(() => new Promise(() => {}));
        root.querySelector('[role="switch"]').click();
        await settle();
        expect(root.querySelectorAll('tbody .skeleton-lines-line').length).toBeGreaterThan(0);
        expect(root.querySelector('.data-table-footer')).toBeNull();
      });

      it('offers 25, 50 and 100 rows per page and keeps the one picked', async () => {
        tickets.state = 'ready';
        await mount({ list: many });
        root.querySelector('.data-table-footer .select-field button').click();
        await settle();
        const rows = [...document.querySelectorAll('[role="menuitemradio"]')];
        expect(rows.map((r) => r.textContent.trim())).toEqual(['25', '50', '100']);
        rows.find((r) => r.textContent.trim() === '25').click();
        await settle();
        const { useTicketsView } = await import('@/composables/useTicketsView.js');
        expect(useTicketsView().itemsPerPage.value).toBe(25);
        expect(bodyRows()).toHaveLength(25);
      });
    });

    it('draws Unassigned and blank sprint, due and points cells for a bare ticket', async () => {
      tickets.state = 'ready';
      await mount({ list: [ticket('T-1')] });
      const cells = bodyRows()[0].querySelectorAll('td');
      expect(cells[5].textContent.trim()).toBe('Unassigned');
      expect(cells[6].textContent.trim()).toBe('');
      expect(cells[7].textContent.trim()).toBe('');
      expect(cells[8].textContent.trim()).toBe('');
    });

    it('draws the assignee handle and the sprint of an assigned ticket', async () => {
      tickets.state = 'ready';
      await mount({ list: [ticket('T-1', { assignee: 'bea', sprint: 'SPRINT-0001' })] });
      const cells = bodyRows()[0].querySelectorAll('td');
      expect(cells[5].textContent).toContain('bea');
      expect(cells[6].textContent.trim()).toBe('SPRINT-0001');
    });

    it('draws No tickets match with Clear filters, which clears the filter text', async () => {
      tickets.state = 'ready';
      await mount({ list: [bug, task] });
      const { useTicketsView } = await import('@/composables/useTicketsView.js');
      useTicketsView().text.value = 'nothing like it';
      await settle();
      expect(root.querySelector('tbody').textContent).toContain('No tickets match');
      buttonNamed('Clear filters').click();
      await settle();
      expect(codes().sort()).toEqual(['T-1', 'T-2']);
    });

    it('sorts a heading with its own comparison', async () => {
      tickets.state = 'ready';
      await mount({ list: [bug, task, ticket('T-3', { priority: 'Medium' })] });
      [...root.querySelectorAll('thead button')].find((b) => b.textContent.includes('Priority')).click();
      await settle();
      expect(codes()).toEqual(['T-2', 'T-3', 'T-1']);
    });
  });
});
