// @vitest-environment happy-dom
import { effectScope, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/planning', params: { code: '' }, query: {} });
});
const push = vi.hoisted(() => vi.fn());
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

const moves = vi.hoisted(() => ({
  moveToGroup: vi.fn(),
  toEdge: vi.fn(),
  reorder: vi.fn(),
  removeRow: vi.fn((code, write) => write()),
}));
vi.mock('@/composables/usePlanningRowMoves.js', () => ({ usePlanningRowMoves: () => moves }));
const batch = vi.hoisted(() => ({ moveTo: vi.fn(), toEdge: vi.fn() }));
vi.mock('@/composables/usePlanningBatchMoves.js', () => ({ usePlanningBatchMoves: () => batch }));
const ask = vi.hoisted(() => vi.fn(async () => true));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => ({ ask }) }));
const api = vi.hoisted(() => ({ archiveTicket: vi.fn(async () => ({})), deleteTicket: vi.fn(async () => ({})) }));
vi.mock('@/api/tickets.js', () => api);
const copyTicketLink = vi.hoisted(() => vi.fn());
vi.mock('@/composables/useClipboard.js', () => ({ useClipboard: () => ({ copyTicketLink }) }));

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
  const { usePlanningRowMenuItems } = await import('@/composables/usePlanningRowMenuItems.js');
  return { ...usePlanningRowMenu(), ...usePlanningRowMenuItems() };
}

const keys = (items) => items.map((it) => it.key ?? 'separator');

/** @type {import('vue').EffectScope} */
let scope;

beforeEach(() => {
  vi.clearAllMocks();
  scope = effectScope();
});

afterEach(() => scope.stop());

describe('the row menu items', () => {
  it('lists the moves for a writer, with the submenu of groups and the current one ticked', async () => {
    const { items } = await load();
    const list = items('DEV-0002');
    expect(keys(list)).toEqual([
      'open',
      'move-to',
      'top',
      'bottom',
      'separator',
      'copy-link',
      'separator',
      'archive',
      'delete',
    ]);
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

  it("ends a writer's list with Archive and the danger item Delete permanently", async () => {
    const { items } = await load();
    const [archive, remove] = items('DEV-0002').slice(-2);
    expect(archive).toMatchObject({ key: 'archive', label: 'Archive' });
    expect(archive.icon.__file).toMatch(/IconArchive.vue$/);
    expect(remove).toMatchObject({ key: 'delete', label: 'Delete permanently', danger: true });
    expect(remove.icon.__file).toMatch(/IconTrash2.vue$/);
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
    expect(keys(items('DEV-0001'))).not.toContain('archive');
    expect(keys(items('DEV-0001'))).not.toContain('delete');
  });

  it('gives a row of a closed sprint Open and Copy link only', async () => {
    const { items } = await load();
    expect(keys(items('DEV-0004'))).toEqual(['open', 'copy-link']);
    expect(keys(items('DEV-0004'))).not.toContain('archive');
    expect(keys(items('DEV-0004'))).not.toContain('delete');
  });

  it('dims the top item for the first row of the group and the bottom item for the last, whatever their columns', async () => {
    const { items } = await load();
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    usePlanningView().sort.doneLast = false;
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

  it('disables top and bottom while sorted, with the hint', async () => {
    const { items } = await load();
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    usePlanningView().pickSort('updated');
    const list = items('DEV-0002');
    const hint = 'Sorted by Last update. Sort by planning order to reorder.';
    expect(list[2]).toMatchObject({ key: 'top', disabled: true, hint });
    expect(list[3]).toMatchObject({ key: 'bottom', disabled: true, hint });
  });

  it("reads first and last within the ticket's part", async () => {
    const { items } = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    usePlanningView().sort.doneLast = true;
    useBoard().tickets.value = [
      ticket('DEV-0001', { sprint: 'SPRINT-0002' }),
      ticket('DEV-0002', { sprint: 'SPRINT-0002' }),
      ticket('DEV-0003', { sprint: 'SPRINT-0002', column: 'done' }),
      ticket('DEV-0004', { sprint: 'SPRINT-0002', column: 'done' }),
    ];
    expect(items('DEV-0003')[2]).toMatchObject({ key: 'top', disabled: true, hint: 'Already first' });
    expect(items('DEV-0003')[3].disabled).toBeFalsy();
    expect(items('DEV-0002')[3]).toMatchObject({ key: 'bottom', disabled: true, hint: 'Already last' });
    expect(items('DEV-0002')[2].disabled).toBeFalsy();
  });
});

describe('the row menu on a selection', () => {
  const selectRows = async (...codes) => {
    const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
    codes.forEach((c) => usePlanningSelection().toggle(c));
  };
  const hint = 'Sorted by Priority. Sort by planning order to reorder.';

  it('is titled with the count and holds the moves and the batch edits on a selected row', async () => {
    const { items } = await load();
    await selectRows('DEV-0001', 'DEV-0002', 'DEV-0005');
    const list = items('DEV-0001');
    expect(list.map((it) => it.key ?? (it.separator ? 'separator' : it.label))).toEqual([
      '3 tickets',
      'move-to',
      'top',
      'bottom',
      'separator',
      'priority',
      'assignee',
      'separator',
      'archive',
      'delete',
    ]);
    expect(list[0].heading).toBe(true);
    expect(list.map((it) => it.label)).toEqual([
      '3 tickets',
      'Move to sprint',
      'Move to the top',
      'Move to the bottom',
      undefined,
      'Priority',
      'Assignee',
      undefined,
      'Archive',
      'Delete permanently',
    ]);
    expect(list[5].submenuLabel).toBe('Priority of 3 tickets');
    expect(list[6].submenuLabel).toBe('Assignee of 3 tickets');
    expect(list[9]).toMatchObject({ danger: true });
    expect(list[1].submenuLabel).toBe('Move 3 tickets to');
    expect(keys(list[1].submenu)).toEqual([
      'to:SPRINT-0002',
      'to:SPRINT-0003',
      'to:SPRINT-0004',
      'separator',
      'to:backlog',
    ]);
    expect(list[1].submenu.every((it) => !it.checked)).toBe(true);
  });

  it('is the single-row menu on an unselected row and leaves the selection as it is', async () => {
    const { items } = await load();
    await selectRows('DEV-0001', 'DEV-0002', 'DEV-0005');
    const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
    expect(keys(items('DEV-0003'))).toContain('open');
    expect(keys(items('DEV-0003'))).toContain('archive');
    expect(usePlanningSelection().selected.value).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0005']);
  });

  it('keeps the single-row menu for a selection of one row', async () => {
    const { items } = await load();
    await selectRows('DEV-0001');
    expect(keys(items('DEV-0001'))).toContain('open');
    expect(keys(items('DEV-0001'))).toContain('archive');
  });

  it('disables the two edge items with the hint while sorted', async () => {
    const { items } = await load();
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    await selectRows('DEV-0001', 'DEV-0002');
    usePlanningView().sort.field = 'priority';
    const list = items('DEV-0001');
    expect(list[2]).toMatchObject({ key: 'top', disabled: true, hint });
    expect(list[3]).toMatchObject({ key: 'bottom', disabled: true, hint });
    usePlanningView().sort.field = 'planning';
    expect(items('DEV-0001')[2].disabled).toBe(false);
  });

  it('disables the moves and the edits while a batch runs', async () => {
    const { items } = await load();
    const { usePlanningBatch } = await import('@/composables/usePlanningBatch.js');
    const { progress } = usePlanningBatch();
    await selectRows('DEV-0001', 'DEV-0002');
    const disabled = () =>
      items('DEV-0001')
        .filter((it) => it.key)
        .map((it) => !!it.disabled);
    progress.value = { done: 1, total: 3, verb: 'Moving' };
    expect(disabled()).toEqual([true, true, true, true, true, true, true]);
    progress.value = null;
    expect(disabled()).toEqual([false, false, false, false, false, false, false]);
  });

  it('gives a viewer no batch items', async () => {
    const { items } = await load({ canWrite: false });
    await selectRows('DEV-0001', 'DEV-0002');
    expect(keys(items('DEV-0001'))).toEqual(['open', 'copy-link']);
  });

  describe('picking', () => {
    async function pickOn(key, code = 'DEV-0001') {
      const menu = await load();
      await selectRows('DEV-0001', 'DEV-0002');
      menu.showFor(code, document.body, document.body);
      menu.pick(key);
      await nextTick();
      await nextTick();
    }

    it('moves the selection to the group a submenu item names, and not the one row', async () => {
      await pickOn('to:SPRINT-0003');
      expect(batch.moveTo).toHaveBeenCalledTimes(1);
      expect(batch.moveTo.mock.calls[0][0].code).toBe('SPRINT-0003');
      expect(moves.moveToGroup).not.toHaveBeenCalled();
    });

    it('moves the selection to the top and the bottom', async () => {
      await pickOn('top');
      expect(batch.toEdge).toHaveBeenCalledWith('top');
      await pickOn('bottom');
      expect(batch.toEdge).toHaveBeenCalledWith('bottom');
      expect(moves.toEdge).not.toHaveBeenCalled();
    });

    it('deletes only the row an unselected row opened the menu for, not the selection', async () => {
      await pickOn('delete', 'DEV-0005');
      await vi.waitFor(() => expect(api.deleteTicket).toHaveBeenCalledTimes(1));
      expect(api.deleteTicket).toHaveBeenCalledWith('DEV-0005');
      expect(ask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Delete DEV-0005 permanently?' }));
    });

    it('still moves one row from an unselected row', async () => {
      await pickOn('to:SPRINT-0003', 'DEV-0005');
      expect(moves.moveToGroup).toHaveBeenCalledTimes(1);
      expect(batch.moveTo).not.toHaveBeenCalled();
      await pickOn('top', 'DEV-0005');
      expect(moves.toEdge).toHaveBeenCalledWith('DEV-0005', 'top');
      expect(batch.toEdge).not.toHaveBeenCalled();
    });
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

  it('asks the archive question and, once confirmed, archives the ticket through the row mover', async () => {
    await pick('archive');
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Archive DEV-0002?', action: 'Archive' }));
    expect(moves.removeRow).toHaveBeenCalledWith('DEV-0002', expect.any(Function));
    await vi.waitFor(() => expect(api.archiveTicket).toHaveBeenCalledWith('DEV-0002'));
  });

  it('asks for the code to type before deleting, then deletes', async () => {
    await pick('delete');
    expect(ask).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Delete DEV-0002 permanently?', action: 'Delete', typed: 'DEV-0002' }),
    );
    await vi.waitFor(() => expect(api.deleteTicket).toHaveBeenCalledWith('DEV-0002'));
  });

  it('writes nothing when the dialog is cancelled', async () => {
    ask.mockResolvedValueOnce(false);
    await pick('archive');
    await nextTick();
    expect(api.archiveTicket).not.toHaveBeenCalled();
  });

  it('copies the link', async () => {
    await pick('copy-link');
    expect(copyTicketLink).toHaveBeenCalledWith('DEV-0002');
  });

  it('opens the ticket', async () => {
    await pick('open');
    expect(push).toHaveBeenCalledWith({ path: '/planning/DEV-0002', query: {} });
  });
});

describe('showing the menu for a row', () => {
  it('opens the registered menu for that ticket under the given element', async () => {
    const { showFor, register, isOpenFor } = await load();
    const show = vi.fn();
    scope.run(() => register(ref({ show, open: false })));
    const el = document.createElement('button');
    showFor('DEV-0005', el, el, { x: 1, y: 2 });
    expect(show).toHaveBeenCalledWith(el, el, { x: 1, y: 2 });
    expect(isOpenFor('DEV-0005')).toBe(false);
  });

  it('knows which ticket the open menu is for', async () => {
    const { showFor, register, isOpenFor } = await load();
    scope.run(() => register(ref({ show: vi.fn(), open: true })));
    showFor('DEV-0005', document.body);
    expect(isOpenFor('DEV-0005')).toBe(true);
    expect(isOpenFor('DEV-0001')).toBe(false);
  });
});

describe('the registered menu', () => {
  it('clears the registered menu when the scope stops', async () => {
    await load();
    const { usePlanningRowMenu } = await import('@/composables/usePlanningRowMenu.js');
    const menu = { show: vi.fn(), hide: vi.fn(), open: true };
    const own = effectScope();
    const { showFor, isOpenFor } = own.run(() => usePlanningRowMenu(ref(menu)));
    const row = document.createElement('li');
    showFor('DEV-0001', row);
    expect(menu.show).toHaveBeenCalledTimes(1);
    expect(isOpenFor('DEV-0001')).toBe(true);
    own.stop();
    showFor('DEV-0001', row);
    expect(menu.show).toHaveBeenCalledTimes(1);
    expect(isOpenFor('DEV-0001')).toBe(false);
  });
});
