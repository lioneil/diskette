// @vitest-environment happy-dom
import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const board = vi.hoisted(() => ({ tickets: null, viewColumns: null, canWrite: null, opened: [] }));
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ tickets: board.tickets }) }));
vi.mock('@/composables/useBoardView.js', () => ({ useBoardView: () => ({ viewColumns: board.viewColumns }) }));
vi.mock('@/composables/useMeta.js', () => ({ useMeta: () => ({ canWrite: board.canWrite }) }));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: (c) => board.opened.push(c) }) }));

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
    board.opened = [];
    deps = {
      ticket: ref({ code: 'DEV-0010', column: 'done' }),
      docs: ref([SPEC, PLAN]),
      documents: { toggle: vi.fn(), close: vi.fn(async () => {}) },
      cover: ref(false),
      fields: ref({ openField: vi.fn() }),
      description: ref({ edit: vi.fn() }),
      menu: ref({ open: vi.fn() }),
      status: ref({ open: vi.fn() }),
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
    expect(deps.fields.value.openField.mock.calls).toEqual([['assignee'], ['priority'], ['labels']]);
    expect(deps.status.value.open).toHaveBeenCalledTimes(1);
    expect(deps.description.value.edit).toHaveBeenCalled();
    expect(deps.menu.value.open).toHaveBeenCalled();
  });

  it('opens the sprint and the epic menus, and e still edits the description', async () => {
    press('s');
    press('E', { shiftKey: true });
    press('e');
    await settle();
    expect(deps.crumbs.value.open.mock.calls).toEqual([['sprint'], ['epic']]);
    expect(deps.description.value.edit).toHaveBeenCalledTimes(1);
  });

  it('leaves the sprint and epic keys alone without write access', async () => {
    board.canWrite.value = false;
    expect(press('s').defaultPrevented).toBe(false);
    press('E', { shiftKey: true });
    await settle();
    expect(deps.crumbs.value.open).not.toHaveBeenCalled();
  });

  it('ignores a second status key while its menu is open', () => {
    press('m');
    document.body.insertAdjacentHTML('beforeend', '<div data-popover="menu"></div>');
    press('m');
    expect(deps.status.value.open).toHaveBeenCalledTimes(1);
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
      deps.status.value.open.mock.invocationCallOrder[0],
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
