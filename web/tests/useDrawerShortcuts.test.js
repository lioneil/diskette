// @vitest-environment happy-dom
import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const board = await vi.hoisted(async () => ({
  meta: (await import('vue')).ref({ sprints: true }),
  tickets: null,
  viewColumns: null,
  canWrite: null,
  opened: [],
  open: null,
  expand: null,
}));
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ tickets: board.tickets }) }));
vi.mock('@/composables/useBoardView.js', () => ({ useBoardView: () => ({ viewColumns: board.viewColumns }) }));
vi.mock('@/composables/useMeta.js', () => ({ useMeta: () => ({ canWrite: board.canWrite, meta: board.meta }) }));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: (c) => board.opened.push(c) }) }));

vi.mock('@/composables/useNewTicketModal.js', () => ({
  useNewTicketModal: () => ({ open: (...a) => board.open(...a) }),
}));
vi.mock('@/composables/useDrawerCollapse.js', () => ({
  useDrawerCollapse: () => ({ expand: (...a) => board.expand(...a) }),
}));

import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useSprints } from '@/composables/useSprints.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useDrawerShortcuts } from '@/composables/useDrawerShortcuts.js';

const SPEC = { kind: 'spec', path: 'docs/dev/done/DEV-0010/DEV-0010-spec-sprints.md' };
const PLAN = { kind: 'plan', path: 'docs/dev/done/DEV-0010/DEV-0010-plan-sprints.md' };

// Lets the actions that wait for the document to close run.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// Presses a key on target, as the browser would, and returns the event.
function press(key, options = {}, target = document.body) {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
  target.dispatchEvent(e);
  return e;
}

let scope;
let deps;

describe('the ticket drawer keys', () => {
  beforeEach(() => {
    document.body.innerHTML = '<input id="field">';
    const done = [
      { code: 'DEV-0009', column: 'done' },
      { code: 'DEV-0010', column: 'done' },
      { code: 'DEV-0002', column: 'done' },
    ];
    board.tickets = ref(done);
    board.viewColumns = ref([{ name: 'done', tickets: done }]);
    board.canWrite = ref(true);
    board.meta.value = { sprints: true };
    board.opened = [];
    board.open = vi.fn();
    board.expand = vi.fn();
    deps = {
      ticket: ref({ code: 'DEV-0010', column: 'done', type: 'epic' }),
      docs: ref([SPEC, PLAN]),
      documents: { toggle: vi.fn(), close: vi.fn(async () => {}) },
      cover: ref(false),
      fields: ref({ openField: vi.fn() }),
      description: ref({ edit: vi.fn() }),
      menu: ref({ open: vi.fn() }),
      crumbs: ref({ open: vi.fn() }),
      copyLink: vi.fn(),
      copyPath: vi.fn(),
    };
    scope = effectScope();
    scope.run(() => useDrawerShortcuts(deps));
  });

  afterEach(() => {
    scope.stop();
    useOverlay().close({ restore: false });
  });

  it('opens the next and the previous ticket in the column', () => {
    expect(press('j').defaultPrevented).toBe(true);
    press('k');
    expect(board.opened).toEqual(['DEV-0002', 'DEV-0009']);
  });

  it('stops at the end of the column', () => {
    deps.ticket.value = { code: 'DEV-0002', column: 'done' };
    press('j');
    expect(board.opened).toEqual([]);
  });

  it('does nothing when the open ticket is not in the column', () => {
    deps.ticket.value = { code: 'DEV-0099', column: 'done' };
    press('j');
    press('k');
    expect(board.opened).toEqual([]);
  });

  it('ignores a held key', () => {
    press('j', { repeat: true });
    press('r', { repeat: true });
    press('1', { repeat: true });
    expect(board.opened).toEqual([]);
    expect(deps.documents.toggle).not.toHaveBeenCalled();
  });

  it('leaves the keys alone while the link popover is open', () => {
    document.body.insertAdjacentHTML('beforeend', '<div data-popover="link"></div>');
    expect(press('j').defaultPrevented).toBe(false);
    expect(board.opened).toEqual([]);
  });

  it('copies the link, not the file path, with Caps Lock on', () => {
    press('Y');
    expect(deps.copyLink).toHaveBeenCalledTimes(1);
    expect(deps.copyPath).not.toHaveBeenCalled();
  });

  it('steps in the board order when a filter hides the open ticket', () => {
    board.viewColumns.value = [{ name: 'done', tickets: [{ code: 'DEV-0009', column: 'done' }] }];
    press('j');
    expect(board.opened).toEqual(['DEV-0002']);
  });

  it('toggles the spec and the document at a place in the list, with focus back on its row', () => {
    press('r');
    press('2');
    press('3');
    expect(deps.documents.toggle.mock.calls).toEqual([
      [SPEC.path, { returnFocus: true }],
      [PLAN.path, { returnFocus: true }],
    ]);
  });

  it('opens the fields, the description and the menu', async () => {
    press('m');
    press('a');
    press('p');
    press('l');
    press('e');
    press('.');
    await settle();
    expect(deps.fields.value.openField.mock.calls).toEqual([['column'], ['assignee'], ['priority'], ['labels']]);
    expect(deps.description.value.edit).toHaveBeenCalled();
    expect(deps.menu.value.open).toHaveBeenCalled();
  });

  it('opens the sprint, the epic and the type menus, and e still edits the description', async () => {
    press('s');
    press('E', { shiftKey: true });
    press('t');
    press('e');
    await settle();
    expect(deps.crumbs.value.open.mock.calls).toEqual([['sprint'], ['epic'], ['type']]);
    expect(deps.description.value.edit).toHaveBeenCalledTimes(1);
  });

  it('does nothing on S while sprints are off', async () => {
    board.meta.value = { sprints: false };
    press('s');
    press('e');
    await settle();
    expect(deps.crumbs.value.open).not.toHaveBeenCalled();
    expect(deps.description.value.edit).toHaveBeenCalledTimes(1);
    board.meta.value = { sprints: true };
    press('s');
    await settle();
    expect(deps.crumbs.value.open).toHaveBeenCalledWith('sprint');
  });

  it('leaves the sprint, epic and type keys alone without write access', async () => {
    board.canWrite.value = false;
    expect(press('s').defaultPrevented).toBe(false);
    press('E', { shiftKey: true });
    expect(press('t').defaultPrevented).toBe(false);
    await settle();
    expect(deps.crumbs.value.open).not.toHaveBeenCalled();
  });

  it('ignores a second status key while its menu is open', () => {
    press('m');
    document.body.insertAdjacentHTML('beforeend', '<div data-popover="menu"></div>');
    press('m');
    expect(deps.fields.value.openField).toHaveBeenCalledTimes(1);
    expect(deps.fields.value.openField).toHaveBeenCalledWith('column');
  });

  it('copies the link and the file path', () => {
    press('y');
    press('Y', { shiftKey: true });
    expect(deps.copyLink).toHaveBeenCalledTimes(1);
    expect(deps.copyPath).toHaveBeenCalledTimes(1);
  });

  it('leaves the write keys alone without write access', async () => {
    board.canWrite.value = false;
    expect(press('m').defaultPrevented).toBe(false);
    press('e');
    await settle();
    expect(deps.fields.value.openField).not.toHaveBeenCalled();
    expect(deps.description.value.edit).not.toHaveBeenCalled();
    press('y');
    expect(deps.copyLink).toHaveBeenCalled();
  });

  it('closes a covering document before a field key', async () => {
    deps.cover.value = true;
    press('m');
    await settle();
    expect(deps.documents.close).toHaveBeenCalled();
    expect(deps.documents.close.mock.invocationCallOrder[0]).toBeLessThan(
      deps.fields.value.openField.mock.invocationCallOrder[0],
    );
  });

  it('stays quiet while typing, with Ctrl, Cmd or Alt, or with a dialog or a menu open', () => {
    press('j', {}, document.getElementById('field'));
    press('j', { ctrlKey: true });
    press('j', { metaKey: true });
    press('j', { altKey: true });
    useOverlay().open('settings');
    press('j');
    useOverlay().close({ restore: false });
    document.body.insertAdjacentHTML('beforeend', '<div data-popover="menu"></div>');
    press('j');
    expect(board.opened).toEqual([]);
  });

  it('opens New ticket with the epic fixed on Shift+C for an epic', () => {
    const e = press('C', { shiftKey: true });
    expect(board.open).toHaveBeenCalledWith('', { parent: 'DEV-0010' });
    expect(e.defaultPrevented).toBe(true);
  });

  it('does nothing on Shift+C for a ticket that is not an epic', () => {
    deps.ticket.value = { code: 'DEV-0010', column: 'done', type: 'feature' };
    const e = press('C', { shiftKey: true });
    expect(board.open).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(false);
  });

  it('leaves plain c to the board', () => {
    const e = press('c');
    expect(board.open).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(false);
  });

  it('does nothing on Shift+C for a viewer, while a field takes typing or while a dialog is open', () => {
    board.canWrite.value = false;
    press('C', { shiftKey: true });
    board.canWrite.value = true;
    press('C', { shiftKey: true }, document.getElementById('field'));
    useOverlay().open('settings');
    press('C', { shiftKey: true });
    expect(board.open).not.toHaveBeenCalled();
  });

  it('expands the Tickets section before it opens the modal on Shift+C', () => {
    press('C', { shiftKey: true });
    expect(board.expand).toHaveBeenCalledWith('tickets');
    expect(board.expand.mock.invocationCallOrder[0]).toBeLessThan(board.open.mock.invocationCallOrder[0]);
  });

  it('closes a covering document before it opens New ticket on Shift+C', async () => {
    deps.cover.value = true;
    press('C', { shiftKey: true });
    await settle();
    expect(deps.documents.close).toHaveBeenCalled();
    expect(deps.documents.close.mock.invocationCallOrder[0]).toBeLessThan(board.open.mock.invocationCallOrder[0]);
  });

  it('stays quiet while the ticket loads', () => {
    deps.ticket.value = null;
    press('j');
    press('y');
    expect(board.opened).toEqual([]);
    expect(deps.copyLink).not.toHaveBeenCalled();
  });

  it('stops listening when its scope ends', () => {
    scope.stop();
    press('j');
    expect(board.opened).toEqual([]);
  });
});

describe('J and K with hidden epics', () => {
  const F1 = { code: 'F-1', column: 'in-progress', type: 'feature' };
  const E1 = { code: 'E-1', column: 'in-progress', type: 'epic' };
  const F2 = { code: 'F-2', column: 'in-progress', type: 'feature' };
  const E2 = { code: 'E-2', column: 'in-progress', type: 'epic' };
  const F3 = { code: 'F-3', column: 'in-progress', type: 'feature' };

  // Mounts the keys with a ticket open, and the lane the board shows.
  const mount = (open, shown, all = [F1, E1, F2, E2, F3]) => {
    board.tickets = ref(all);
    board.viewColumns = ref([{ name: 'in-progress', tickets: shown }]);
    board.canWrite = ref(true);
    board.meta.value = { sprints: true };
    board.opened = [];
    scope = effectScope();
    scope.run(() =>
      useDrawerShortcuts({
        ticket: ref(open),
        docs: ref([]),
        documents: { toggle: vi.fn(), close: vi.fn(async () => {}) },
        cover: ref(false),
        fields: ref(null),
        description: ref(null),
        menu: ref(null),
        crumbs: ref(null),
        copyLink: vi.fn(),
        copyPath: vi.fn(),
      }),
    );
  };

  beforeEach(() => {
    useBoardEpics().isShowingEpics.value = false;
  });

  afterEach(() => {
    scope.stop();
    useOverlay().close({ restore: false });
  });

  it('steps from an open hidden epic to the tickets around it that are not epics', () => {
    mount(E1, [F1, F2, F3]);
    press('j');
    press('k');
    expect(board.opened).toEqual(['F-2', 'F-1']);
    scope.stop();
    mount(E2, [F1, F2, F3]);
    press('j');
    expect(board.opened).toEqual(['F-3']);
  });

  it('steps past two hidden epics side by side', () => {
    const all = [F1, E1, E2, F2];
    mount(E1, [F1, F2], all);
    press('j');
    expect(board.opened).toEqual(['F-2']);
    scope.stop();
    mount(E2, [F1, F2], all);
    press('k');
    expect(board.opened).toEqual(['F-1']);
  });

  it('steps over a hidden epic when a filter hides the open ticket', () => {
    mount(F1, []);
    press('j');
    expect(board.opened).toEqual(['F-2']);
  });

  it('steps over a ticket outside the active sprint when a filter hides the open ticket', () => {
    useSprints().sprints.value = [{ code: 'SPRINT-0001', state: 'active' }];
    const inSprint = { ...F1, sprint: 'SPRINT-0001' };
    const outside = { ...F2, sprint: 'SPRINT-0002' };
    const next = { ...F3, sprint: 'SPRINT-0001' };
    mount(inSprint, [], [inSprint, outside, next]);
    press('j');
    useSprints().sprints.value = [];
    expect(board.opened).toEqual(['F-3']);
  });

  it('steps through epics while they show', () => {
    useBoardEpics().isShowingEpics.value = true;
    mount(F1, []);
    press('j');
    expect(board.opened).toEqual(['E-1']);
  });
});
