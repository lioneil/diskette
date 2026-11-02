// @vitest-environment happy-dom
import { nextTick, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/planning', params: { code: '' }, query: {} });
});
const push = vi.hoisted(() => vi.fn());
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

const moves = vi.hoisted(() => ({ moveToGroup: vi.fn(), toEdge: vi.fn(), reorder: vi.fn() }));
vi.mock('@/composables/useBacklogMoves.js', () => ({ useBacklogMoves: () => moves }));
const copyTicketLink = vi.hoisted(() => vi.fn());
vi.mock('@/composables/useCopy.js', () => ({ useCopy: () => ({ copyTicketLink }) }));

const columns = [{ name: 'todo' }, { name: 'in-progress' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

async function load({ canWrite = true } = {}) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns, can_write: canWrite };
  useSprints().sprints.value = [
    { code: 'SPRINT-0001', state: 'closed', name: 'Old' },
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0004', state: 'planned', name: 'Later' },
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
  ];
  useBoard().tickets.value = [
    ticket('DEV-0001', { sprint: 'SPRINT-0002' }),
    ticket('DEV-0002', { sprint: 'SPRINT-0002' }),
    ticket('DEV-0003', { sprint: 'SPRINT-0002', column: 'done' }),
    ticket('DEV-0004', { sprint: 'SPRINT-0001', column: 'done' }),
    ticket('DEV-0005'),
  ];
  const { usePlanningRowMenu } = await import('@/composables/usePlanningRowMenu.js');
  return usePlanningRowMenu();
}

const keys = (items) => items.map((it) => it.key ?? 'separator');

beforeEach(() => vi.clearAllMocks());

describe('the row menu items', () => {
  it('lists the moves for a writer, with the submenu of groups and the current one ticked', async () => {
    const { items } = await load();
    const list = items('DEV-0002');
    expect(keys(list)).toEqual(['open', 'move-to', 'top', 'bottom', 'separator', 'copy-link']);
    const move = list[1];
    expect(move.submenuLabel).toBe('Move DEV-0002 to');
    expect(keys(move.submenu)).toEqual([
      'to:SPRINT-0002',
      'to:SPRINT-0003',
      'to:SPRINT-0004',
      'separator',
      'to:backlog',
    ]);
    expect(move.submenu.map((it) => it.checked)).toEqual([true, false, false, undefined, false]);
    expect(move.submenu[0]).toMatchObject({ badge: 'Active', role: 'menuitemradio' });
    expect(move.submenu[1].badge).toBeUndefined();
  });

  it('ticks the backlog for a ticket in no sprint', async () => {
    const { items } = await load();
    const move = items('DEV-0005')[1];
    expect(move.submenu.at(-1)).toMatchObject({ key: 'to:backlog', label: 'Backlog', checked: true });
  });

  it('lists the backlog for a done ticket as for any other', async () => {
    const { items } = await load();
    expect(keys(items('DEV-0003')[1].submenu)).toEqual([
      'to:SPRINT-0002',
      'to:SPRINT-0003',
      'to:SPRINT-0004',
      'separator',
      'to:backlog',
    ]);
  });

  it('gives a reader Open and Copy link only', async () => {
    const { items } = await load({ canWrite: false });
    expect(keys(items('DEV-0001'))).toEqual(['open', 'copy-link']);
  });

  it('gives a row of a closed sprint Open and Copy link only', async () => {
    const { items } = await load();
    expect(keys(items('DEV-0004'))).toEqual(['open', 'copy-link']);
  });

  it('dims the top item for the first row of the group and the bottom item for the last, whatever their columns', async () => {
    const { items } = await load();
    const first = items('DEV-0001');
    expect(first[2]).toMatchObject({ disabled: true, hint: 'Already first' });
    expect(first[3].disabled).toBeFalsy();
    const middle = items('DEV-0002');
    expect(middle[2].disabled).toBeFalsy();
    expect(middle[3].disabled).toBeFalsy();
    const last = items('DEV-0003');
    expect(last[2].disabled).toBeFalsy();
    expect(last[3]).toMatchObject({ disabled: true, hint: 'Already last' });
  });
});

describe('picking an item', () => {
  async function pick(key, code = 'DEV-0002') {
    const menu = await load();
    menu.showFor(code, document.body, document.body);
    menu.pick(key);
    await nextTick();
    await nextTick();
    return menu;
  }

  it('moves to the group a submenu item names', async () => {
    await pick('to:SPRINT-0003');
    const { groupsInOrder } = (await import('@/composables/usePlanningGroups.js')).usePlanningGroups();
    expect(moves.moveToGroup).toHaveBeenCalledTimes(1);
    expect(moves.moveToGroup.mock.calls[0][0]).toBe('DEV-0002');
    expect(moves.moveToGroup.mock.calls[0][1]).toBe(groupsInOrder()[1]);
  });

  it('moves to the top and the bottom of the group', async () => {
    await pick('top');
    expect(moves.toEdge).toHaveBeenCalledWith('DEV-0002', 'top');
    await pick('bottom');
    expect(moves.toEdge).toHaveBeenCalledWith('DEV-0002', 'bottom');
  });

  it('copies the link', async () => {
    await pick('copy-link');
    expect(copyTicketLink).toHaveBeenCalledWith('DEV-0002');
  });

  it('opens the ticket', async () => {
    await pick('open');
    expect(push).toHaveBeenCalledWith({ path: '/planning/DEV-0002' });
  });
});

describe('showing the menu for a row', () => {
  it('opens the registered menu for that ticket under the given element', async () => {
    const { showFor, register, isOpenFor } = await load();
    const show = vi.fn();
    register(ref({ show, open: false }));
    const el = document.createElement('button');
    showFor('DEV-0005', el, el, { x: 1, y: 2 });
    expect(show).toHaveBeenCalledWith(el, el, { x: 1, y: 2 });
    expect(isOpenFor('DEV-0005')).toBe(false);
  });

  it('knows which ticket the open menu is for', async () => {
    const { showFor, register, isOpenFor } = await load();
    register(ref({ show: vi.fn(), open: true }));
    showFor('DEV-0005', document.body);
    expect(isOpenFor('DEV-0005')).toBe(true);
    expect(isOpenFor('DEV-0001')).toBe(false);
  });
});
