// @vitest-environment happy-dom
import { effectScope, nextTick, reactive, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/board', params: { code: '' }, query: {} });
});
const push = vi.hoisted(() => vi.fn());
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

const api = vi.hoisted(() => ({
  moveTicket: vi.fn(async (code, column) => ({ code, column, hash: 'h' })),
  editTicket: vi.fn(async (code, fields) => ({ code, hash: 'h', ...fields })),
  archiveTicket: vi.fn(async () => ({})),
  deleteTicket: vi.fn(async () => ({})),
  getTicket: vi.fn(async () => ({ hash: 'h' })),
}));
vi.mock('@/api/tickets.js', () => api);
const ask = vi.hoisted(() => vi.fn(async () => true));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => ({ ask }) }));
const clipboard = vi.hoisted(() => ({ copy: vi.fn(), copyTicketLink: vi.fn(), copyPath: vi.fn() }));
vi.mock('@/composables/useClipboard.js', () => ({ useClipboard: () => clipboard }));

const columns = [
  { name: 'todo' },
  { name: 'in-progress' },
  { name: 'done', resolved: true },
  { name: 'archived', hidden: true },
];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  assignee: '',
  path: `docs/dev/todo/${code}/${code}.md`,
  rank: Number(code.slice(-4)) * 1024,
  ...extra,
});

async function load({ canWrite = true, tickets, activeSprint } = {}) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = {
    dir: '/w',
    columns,
    can_write: canWrite,
    team: [{ handle: 'ana' }, { handle: 'ben' }],
  };
  if (activeSprint) {
    const { useSprints } = await import('@/composables/useSprints.js');
    useSprints().sprints.value = [{ code: activeSprint, state: 'active' }];
  }
  useBoard().tickets.value = tickets ?? [ticket('ABC-0001'), ticket('ABC-0002'), ticket('ABC-0003')];
  const { useTicketContextMenu } = await import('@/composables/useTicketContextMenu.js');
  const menu = useTicketContextMenu();
  return { menu, useBoard, useMeta };
}

const keys = (items) => items.map((it) => it.key ?? 'separator');
const find = (items, key) => items.find((it) => it.key === key);

/** @type {import('vue').EffectScope} */
let scope;

beforeEach(() => {
  vi.clearAllMocks();
  scope = effectScope();
});

afterEach(() => {
  scope.stop();
  document.body.innerHTML = '';
});

describe('the ticket menu items', () => {
  it("lists the writer's items in order with the icons and the danger row", async () => {
    const { menu } = await load();
    const list = menu.items('ABC-0002');
    expect(keys(list)).toEqual([
      'open',
      'select',
      'move-to',
      'top',
      'bottom',
      'priority',
      'assignee',
      'separator',
      'copy-code',
      'copy-link',
      'copy-path',
      'separator',
      'archive',
      'delete',
    ]);
    const icons = list.filter((it) => it.key).map((it) => it.icon.__file.split('/').pop());
    expect(icons).toEqual([
      'IconExternalLink.vue',
      'IconSquareCheck.vue',
      'IconColumns3.vue',
      'IconArrowUpDown.vue',
      'IconArrowUpDown.vue',
      'IconSignal.vue',
      'IconUser.vue',
      'IconCopy.vue',
      'IconLink.vue',
      'IconFileText.vue',
      'IconArchive.vue',
      'IconTrash2.vue',
    ]);
    expect(list.filter((it) => it.key).map((it) => it.label)).toEqual([
      'Open',
      'Select',
      'Move to',
      'Move to the top of its lane',
      'Move to the bottom of its lane',
      'Priority',
      'Assign to',
      'Copy code',
      'Copy link',
      'Copy file path',
      'Archive',
      'Delete permanently',
    ]);
    expect(find(list, 'delete').danger).toBe(true);
    expect(find(list, 'move-to').submenuLabel).toBe('Move ABC-0002 to');
    expect(find(list, 'priority').submenuLabel).toBe('Priority of ABC-0002');
    expect(find(list, 'assignee').submenuLabel).toBe('Assign ABC-0002 to');
  });

  it('offers the selection menu only on one of several selected cards, and locks both menus while a batch runs', async () => {
    const { menu } = await load({
      tickets: ['ABC-0001', 'ABC-0002', 'ABC-0003', 'ABC-0004'].map((code) => ticket(code)),
    });
    const { useBoardSelection } = await import('@/composables/useBoardSelection.js');
    const { useBatch } = await import('@/composables/useBatch.js');
    const selection = useBoardSelection();
    ['ABC-0001', 'ABC-0002', 'ABC-0003'].forEach((code) => selection.toggle(code));
    const unselected = menu.items('ABC-0004');
    expect(find(unselected, 'select').label).toBe('Select');
    expect(unselected.some((it) => it.heading)).toBe(false);
    expect(menu.menuLabel('ABC-0004')).toBe('Actions for ABC-0004');
    expect(menu.items('ABC-0002')[0]).toMatchObject({ heading: true, label: '3 tickets' });
    expect(menu.menuLabel('ABC-0002')).toBe('Actions for 3 tickets');

    selection.clear();
    selection.toggle('ABC-0002');
    const only = menu.items('ABC-0002');
    expect(find(only, 'select').label).toBe('Deselect');
    expect(only.some((it) => it.heading)).toBe(false);

    useBatch().progress.value = { done: 0, total: 1, verb: 'Moving' };
    const busy = menu.items('ABC-0002');
    expect(find(busy, 'select').disabled).toBe(true);
    expect(find(busy, 'move-to').disabled).toBe(true);
    useBatch().progress.value = null;
  });

  it('lists only Open and the copies for a viewer', async () => {
    const { menu } = await load({ canWrite: false });
    expect(keys(menu.items('ABC-0002'))).toEqual(['open', 'separator', 'copy-code', 'copy-link', 'copy-path']);
  });

  it('gives no items for a code the board lacks', async () => {
    const { menu } = await load();
    expect(menu.items('ABC-9999')).toEqual([]);
  });

  it("the Move to submenu lists the shown lanes in order and ticks the card's lane", async () => {
    const { menu } = await load();
    const sub = find(menu.items('ABC-0002'), 'move-to').submenu;
    expect(sub.map((it) => it.key)).toEqual(['lane:todo', 'lane:in-progress', 'lane:done']);
    expect(sub.map((it) => it.checked)).toEqual([true, false, false]);
    expect(sub.every((it) => it.role === 'menuitemradio')).toBe(true);
  });

  it('an epic that has tickets disables every other lane with Follows its tickets', async () => {
    const { menu } = await load({
      tickets: [ticket('ABC-0001', { type: 'epic' }), ticket('ABC-0002', { parent: 'ABC-0001' })],
    });
    const sub = find(menu.items('ABC-0001'), 'move-to').submenu;
    const off = sub.filter((it) => it.disabled);
    expect(off.map((it) => it.key)).toEqual(['lane:in-progress', 'lane:done']);
    expect(off.every((it) => it.hint === 'Follows its tickets')).toBe(true);
  });

  it('disables top for the first card and bottom for the last, among every card of the lane even while a filter hides some, and ignoring an epic the board hides', async () => {
    const { menu, useBoard } = await load({
      tickets: [
        ticket('ABC-0000', { type: 'epic' }),
        ticket('ABC-0001'),
        ticket('ABC-0002'),
        ticket('ABC-0003'),
        ticket('ABC-0004', { column: 'done' }),
      ],
    });
    const { useBoardView } = await import('@/composables/useBoardView.js');
    useBoardView().text.value = 'ABC-0003';
    expect(useBoard().tickets.value).toHaveLength(5);
    const first = menu.items('ABC-0001');
    expect(find(first, 'top')).toMatchObject({ disabled: true, hint: 'Already first' });
    expect(find(first, 'bottom').disabled).toBeFalsy();
    const middle = menu.items('ABC-0002');
    expect(find(middle, 'top').disabled).toBeFalsy();
    expect(find(middle, 'bottom').disabled).toBeFalsy();
    const last = menu.items('ABC-0003');
    expect(find(last, 'top').disabled).toBeFalsy();
    expect(find(last, 'bottom')).toMatchObject({ disabled: true, hint: 'Already last' });
  });

  it('reads a lane as only the active sprint tickets, so the first card shown has Move to the top disabled', async () => {
    const { menu } = await load({
      activeSprint: 'SPRINT-0001',
      tickets: [
        ticket('ABC-0001'),
        ticket('ABC-0002', { sprint: 'SPRINT-0001' }),
        ticket('ABC-0003', { sprint: 'SPRINT-0001' }),
      ],
    });
    expect(find(menu.items('ABC-0002'), 'top')).toMatchObject({ disabled: true, hint: 'Already first' });
    expect(find(menu.items('ABC-0003'), 'bottom')).toMatchObject({ disabled: true, hint: 'Already last' });
  });

  it('disables both for a lane of one card, naming first on top and last on bottom', async () => {
    const { menu } = await load({ tickets: [ticket('ABC-0001')] });
    const list = menu.items('ABC-0001');
    expect(find(list, 'top')).toMatchObject({ disabled: true, hint: 'Already first' });
    expect(find(list, 'bottom')).toMatchObject({ disabled: true, hint: 'Already last' });
  });

  it('disables both with the sort label while the board is not in planning order', async () => {
    const { menu } = await load();
    const { useBoardSort } = await import('@/composables/useBoardSort.js');
    useBoardSort().pickSort('priority');
    const list = menu.items('ABC-0002');
    const hint = 'Sorted by Priority. Sort by planning order to reorder.';
    expect(find(list, 'top')).toMatchObject({ disabled: true, hint });
    expect(find(list, 'bottom')).toMatchObject({ disabled: true, hint });
  });

  it('names Board order in the sort hint while sprints are off', async () => {
    const { menu } = await load();
    const { useMeta } = await import('@/composables/useMeta.js');
    const { useBoardSort } = await import('@/composables/useBoardSort.js');
    useMeta().meta.value.sprints = false;
    useBoardSort().pickSort('priority');
    expect(find(menu.items('ABC-0002'), 'top')).toMatchObject({
      hint: 'Sorted by Priority. Sort by board order to reorder.',
    });
  });

  it("the Priority and Assign to submenus tick the ticket's values", async () => {
    const { menu } = await load({
      tickets: [ticket('ABC-0001', { priority: 'High', assignee: 'ben' }), ticket('ABC-0002')],
    });
    const list = menu.items('ABC-0001');
    const prio = find(list, 'priority').submenu;
    expect(prio.filter((it) => it.checked).map((it) => it.key)).toEqual(['priority:High']);
    const who = find(list, 'assignee').submenu;
    expect(who.map((it) => it.key)).toEqual(['assignee:ana', 'assignee:ben', 'assignee:']);
    expect(who.filter((it) => it.checked).map((it) => it.key)).toEqual(['assignee:ben']);
    expect([...prio, ...who].every((it) => it.role === 'menuitemradio')).toBe(true);
    const bare = find(menu.items('ABC-0002'), 'assignee').submenu;
    expect(bare.filter((it) => it.checked).map((it) => it.key)).toEqual(['assignee:']);
  });
});

describe('picking an item', () => {
  async function pick(key, code = 'ABC-0002', options) {
    const loaded = await load(options);
    loaded.menu.menuFor(code).show(document.body, document.body);
    loaded.menu.pick(key);
    await nextTick();
    await nextTick();
    return loaded;
  }
  const toasts = async () => (await import('@/composables/useToast.js')).useToast().toasts.value.map((t) => t.message);

  it('moves to a lane and says so', async () => {
    await pick('lane:in-progress');
    expect(api.moveTicket).toHaveBeenCalledWith('ABC-0002', 'in-progress', null, false);
    await vi.waitFor(async () => expect(await toasts()).toContain('Moved ABC-0002 to in-progress'));
  });

  it('moves to the top with position 0', async () => {
    await pick('top');
    expect(api.moveTicket).toHaveBeenCalledWith('ABC-0002', 'todo', 0, false);
  });

  it("moves to the bottom with the count of the lane's other cards", async () => {
    await pick('bottom', 'ABC-0001');
    expect(api.moveTicket).toHaveBeenCalledWith('ABC-0001', 'todo', 2, false);
  });

  it('moves to the bottom past a hidden epic ranked inside the lane, so the card shows last', async () => {
    api.moveTicket.mockReturnValueOnce(new Promise(() => {}));
    const { useBoard } = await pick('bottom', 'ABC-0001', {
      tickets: [
        ticket('ABC-0001'),
        ticket('ABC-0002'),
        ticket('ABC-0009', { type: 'epic', rank: 3072 }),
        ticket('ABC-0003'),
      ],
    });
    const { useBoardEpics } = await import('@/composables/useBoardEpics.js');
    const { isOnBoard } = useBoardEpics();
    expect(api.moveTicket).toHaveBeenCalledWith('ABC-0001', 'todo', 3, false);
    const shown = useBoard()
      .ordered.value.filter((t) => t.column === 'todo' && isOnBoard(t))
      .map((t) => t.code);
    expect(shown).toEqual(['ABC-0002', 'ABC-0003', 'ABC-0001']);
  });

  it('sets a priority and says so', async () => {
    await pick('priority:High');
    expect(api.editTicket).toHaveBeenCalledWith('ABC-0002', { priority: 'High' }, undefined, false);
    await vi.waitFor(async () => expect(await toasts()).toContain('ABC-0002 priority set to High'));
  });

  it('unassigns with an empty handle', async () => {
    await pick('assignee:', 'ABC-0002', {
      tickets: [ticket('ABC-0002', { assignee: 'ana' })],
    });
    expect(api.editTicket).toHaveBeenCalledWith('ABC-0002', { assignee: '' }, undefined, false);
    await vi.waitFor(async () => expect(await toasts()).toContain('ABC-0002 unassigned'));
  });

  it('copies the code, the link and the file path', async () => {
    await pick('copy-code');
    expect(clipboard.copy).toHaveBeenCalledWith('ABC-0002', 'Copied ABC-0002');
    await pick('copy-link');
    expect(clipboard.copyTicketLink).toHaveBeenCalledWith('ABC-0002');
    await pick('copy-path');
    expect(clipboard.copyPath).toHaveBeenCalledWith('docs/dev/todo/ABC-0002/ABC-0002.md');
  });

  it('opens the ticket', async () => {
    await pick('open');
    expect(push).toHaveBeenCalledWith(expect.objectContaining({ path: '/board/ABC-0002' }));
  });

  it('a pick of the ticked value sends no request', async () => {
    await pick('lane:todo');
    await pick('priority:Medium');
    await pick('assignee:');
    expect(api.moveTicket).not.toHaveBeenCalled();
    expect(api.editTicket).not.toHaveBeenCalled();
  });

  it('puts the old value back and toasts a warning when the server refuses', async () => {
    api.moveTicket.mockRejectedValueOnce(Object.assign(new Error('Server error'), { status: 500 }));
    const { menu } = await load();
    const board = (await import('@/composables/useBoard.js')).useBoard();
    menu.menuFor('ABC-0002').show(document.body, document.body);
    menu.pick('lane:done');
    await vi.waitFor(() => expect(api.moveTicket).toHaveBeenCalled());
    const { useToast } = await import('@/composables/useToast.js');
    await vi.waitFor(() => expect(useToast().toasts.value.at(-1)?.kind).toBe('warning'));
    expect(board.tickets.value.find((t) => t.code === 'ABC-0002').column).toBe('todo');
  });

  describe('focus after a move', () => {
    const lane = (name, inner) => `
      <section data-kanban-column><button data-column-toggle></button>
        <div data-column="${name}">${inner}</div>
      </section>`;
    const card = '<div data-code="ABC-0002"><button data-card="ABC-0002"></button></div>';

    // Starts a move to in-progress whose request stays pending until `release` is called.
    async function startMove(html) {
      let release;
      api.moveTicket.mockReturnValueOnce(
        new Promise((resolve) => {
          release = () => resolve({ code: 'ABC-0002', column: 'in-progress', hash: 'h' });
        }),
      );
      const loaded = await load();
      document.body.innerHTML = html;
      loaded.menu.menuFor('ABC-0002').show(document.body, document.body);
      loaded.menu.pick('lane:in-progress');
      return { ...loaded, release };
    }

    it('puts focus on the card before the request settles', async () => {
      const { release } = await startMove(lane('in-progress', card));
      await vi.waitFor(() => expect(api.moveTicket).toHaveBeenCalled());
      await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-card="ABC-0002"]')));
      release();
    });

    it('keeps focus on a control the user moved to while the request is pending', async () => {
      const { release } = await startMove(lane('in-progress', card) + '<input id="filter">');
      await vi.waitFor(() => expect(api.moveTicket).toHaveBeenCalled());
      await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-card="ABC-0002"]')));
      const input = document.querySelector('#filter');
      input.focus();
      release();
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(document.activeElement).toBe(input);
    });

    it('takes focus back after the request settles when focus fell to the page', async () => {
      const { release } = await startMove(lane('in-progress', card));
      await vi.waitFor(() => expect(api.moveTicket).toHaveBeenCalled());
      await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-card="ABC-0002"]')));
      document.querySelector('[data-card="ABC-0002"]').blur();
      release();
      await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-card="ABC-0002"]')));
    });

    it("puts focus on a collapsed lane's toggle, since its cards are not drawn", async () => {
      const loaded = await load();
      const { useBoardView } = await import('@/composables/useBoardView.js');
      useBoardView().collapsed.add('in-progress');
      document.body.innerHTML = lane('in-progress', '') + lane('todo', card);
      loaded.menu.menuFor('ABC-0002').show(document.body, document.body);
      loaded.menu.pick('lane:in-progress');
      const toggle = document
        .querySelector('[data-column="in-progress"]')
        .closest('section')
        .querySelector('[data-column-toggle]');
      await vi.waitFor(() => expect(document.activeElement).toBe(toggle));
    });
  });

  it('runs a pick a tick later, after the menu has returned focus', async () => {
    const { menu } = await load();
    menu.menuFor('ABC-0002').show(document.body, document.body);
    menu.pick('copy-link');
    expect(clipboard.copyTicketLink).not.toHaveBeenCalled();
    await nextTick();
    expect(clipboard.copyTicketLink).toHaveBeenCalledWith('ABC-0002');
  });
});

describe('archiving and deleting', () => {
  const lane = (codes) => `
    <section data-kanban-column><button data-column-toggle></button>
      <div data-column="todo">${codes
        .map((c) => `<div data-code="${c}"><button data-card="${c}"></button></div>`)
        .join('')}</div>
    </section>`;

  async function run(key, codes, answer = true) {
    ask.mockResolvedValueOnce(answer);
    const { menu } = await load();
    document.body.innerHTML = lane(codes);
    menu.menuFor('ABC-0002').show(document.body, document.body);
    menu.pick(key);
    await nextTick();
    await vi.waitFor(() => expect(ask).toHaveBeenCalled());
  }

  it("focuses the next card after an archive, else the previous, else the lane's fold button", async () => {
    await run('archive', ['ABC-0001', 'ABC-0002', 'ABC-0003']);
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-card="ABC-0003"]')));
    await run('archive', ['ABC-0001', 'ABC-0002']);
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-card="ABC-0001"]')));
    await run('archive', ['ABC-0002']);
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-column-toggle]')));
    expect(api.archiveTicket).toHaveBeenCalledTimes(3);
  });

  it('focuses the card when the confirm is cancelled', async () => {
    await run('delete', ['ABC-0001', 'ABC-0002'], false);
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-card="ABC-0002"]')));
    expect(api.deleteTicket).not.toHaveBeenCalled();
  });
});

describe('the registered menu', () => {
  it('opens the registered menu for a ticket and clears it when the scope stops', async () => {
    const { useTicketContextMenu } = await load().then(() => import('@/composables/useTicketContextMenu.js'));
    const shown = { show: vi.fn(), open: false, hide: vi.fn() };
    const own = effectScope();
    const menu = own.run(() => useTicketContextMenu(ref(shown)));
    const el = document.createElement('button');
    menu.menuFor('ABC-0001').show(el, el, { x: 1, y: 2 });
    expect(shown.show).toHaveBeenCalledWith(el, el, { x: 1, y: 2 });
    expect(menu.current.value).toBe('ABC-0001');
    own.stop();
    menu.menuFor('ABC-0001').show(el);
    expect(shown.show).toHaveBeenCalledTimes(1);
  });

  it('says whether the menu is open for a code', async () => {
    const { useTicketContextMenu } = await load().then(() => import('@/composables/useTicketContextMenu.js'));
    const shown = reactive({ show: vi.fn(), open: false, hide: vi.fn() });
    const own = effectScope();
    const menu = own.run(() => useTicketContextMenu(ref(shown)));
    const el = document.createElement('button');
    menu.menuFor('ABC-0001').show(el);
    expect(menu.isOpenFor('ABC-0001')).toBe(false);
    shown.open = true;
    expect(menu.isOpenFor('ABC-0001')).toBe(true);
    expect(menu.isOpenFor('ABC-0002')).toBe(false);
    shown.open = false;
    expect(menu.isOpenFor('ABC-0001')).toBe(false);
    own.stop();
  });
});
