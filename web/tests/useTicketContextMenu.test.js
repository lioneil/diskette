// @vitest-environment happy-dom
import { effectScope, nextTick, ref } from 'vue';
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
const clipboard = vi.hoisted(() => ({ copyTicketLink: vi.fn(), copyPath: vi.fn() }));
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
  rank: code,
  ...extra,
});

async function load({ canWrite = true, tickets } = {}) {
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
  useBoard().tickets.value = tickets ?? [
    ticket('ABC-0001', { rank: 'a' }),
    ticket('ABC-0002', { rank: 'b' }),
    ticket('ABC-0003', { rank: 'c' }),
  ];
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
      'move-to',
      'top',
      'bottom',
      'priority',
      'assignee',
      'separator',
      'copy-link',
      'copy-path',
      'separator',
      'archive',
      'delete',
    ]);
    const icons = list.filter((it) => it.key).map((it) => it.icon.__file.split('/').pop());
    expect(icons).toEqual([
      'IconExternalLink.vue',
      'IconColumns3.vue',
      'IconArrowUpDown.vue',
      'IconArrowUpDown.vue',
      'IconSignal.vue',
      'IconUser.vue',
      'IconLink.vue',
      'IconCopy.vue',
      'IconArchive.vue',
      'IconTrash2.vue',
    ]);
    expect(list.filter((it) => it.key).map((it) => it.label)).toEqual([
      'Open',
      'Move to',
      'Move to the top of its lane',
      'Move to the bottom of its lane',
      'Priority',
      'Assign to',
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

  it('lists only Open and the copies for a viewer', async () => {
    const { menu } = await load({ canWrite: false });
    expect(keys(menu.items('ABC-0002'))).toEqual(['open', 'separator', 'copy-link', 'copy-path']);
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
        ticket('ABC-0000', { type: 'epic', rank: '0' }),
        ticket('ABC-0001', { rank: 'a' }),
        ticket('ABC-0002', { rank: 'b' }),
        ticket('ABC-0003', { rank: 'c' }),
        ticket('ABC-0004', { rank: 'd', column: 'done' }),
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
    loaded.menu.showFor(code, document.body, document.body);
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

  it('copies the link and the file path', async () => {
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
    menu.showFor('ABC-0002', document.body, document.body);
    menu.pick('lane:done');
    await vi.waitFor(() => expect(api.moveTicket).toHaveBeenCalled());
    const { useToast } = await import('@/composables/useToast.js');
    await vi.waitFor(() => expect(useToast().toasts.value.at(-1)?.kind).toBe('warning'));
    expect(board.tickets.value.find((t) => t.code === 'ABC-0002').column).toBe('todo');
  });

  it('focuses the card in its new place after a move', async () => {
    const { menu } = await load();
    document.body.innerHTML = `
      <div data-column="in-progress"><div data-code="ABC-0002"><button data-card="ABC-0002"></button></div></div>`;
    const card = document.querySelector('[data-card="ABC-0002"]');
    menu.showFor('ABC-0002', document.body, document.body);
    menu.pick('lane:in-progress');
    await vi.waitFor(() => expect(document.activeElement).toBe(card));
  });

  it('runs a pick a tick later, after the menu has returned focus', async () => {
    const { menu } = await load();
    menu.showFor('ABC-0002', document.body, document.body);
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
    menu.showFor('ABC-0002', document.body, document.body);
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
    const { menu } = await load();
    const shown = { show: vi.fn(), open: false };
    const own = effectScope();
    own.run(() => menu.register(ref(shown)));
    const el = document.createElement('button');
    menu.menuFor('ABC-0001').show(el, el, { x: 1, y: 2 });
    expect(shown.show).toHaveBeenCalledWith(el, el, { x: 1, y: 2 });
    expect(menu.current.value).toBe('ABC-0001');
    own.stop();
    menu.showFor('ABC-0001', el);
    expect(shown.show).toHaveBeenCalledTimes(1);
  });
});
