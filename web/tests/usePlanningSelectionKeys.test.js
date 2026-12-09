// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const columns = [{ name: 'todo' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

let app;
let handle;
let selection;
let overlay;
let sheet;
let batch;

const markup = (code, list = 'main') =>
  `<div data-planning-row><button data-row="${code}" data-list="${list}" tabindex="0"></button></div>`;

// Mounts a small host that binds the composable, with the board's modules freshly loaded and the rows drawn as the page
// draws them: DEV-0009 and DEV-0010 in the active sprint, DEV-0011 in the backlog and DEV-0012 in a closed sprint.
async function load({ canWrite = true } = {}) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns, can_write: canWrite };
  useSprints().sprints.value = [
    { code: 'SPRINT-0002', state: 'active' },
    { code: 'SPRINT-0001', state: 'closed' },
  ];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = [
    ticket('DEV-0009', { sprint: 'SPRINT-0002' }),
    ticket('DEV-0010', { sprint: 'SPRINT-0002' }),
    ticket('DEV-0011'),
    ticket('DEV-0012', { sprint: 'SPRINT-0001', column: 'done' }),
  ];
  await nextTick();
  document.body.innerHTML = `${markup('DEV-0009')}${markup('DEV-0010')}${markup('DEV-0011')}${markup('DEV-0012', 'closed')}<div data-planning-search><input id="filter" /></div><div data-drawer="ticket"><input id="title" /><div id="editor" contenteditable="true" tabindex="0"></div></div><textarea id="note"></textarea>`;
  const { usePlanningSelectionKeys } = await import('@/composables/usePlanningSelectionKeys.js');
  const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
  const { useOverlay } = await import('@/composables/useOverlay.js');
  const { useEpicsSheetState } = await import('@/composables/useEpicsSheetState.js');
  selection = usePlanningSelection();
  overlay = useOverlay();
  sheet = useEpicsSheetState();
  batch = (await import('@/composables/usePlanningBatchMoves.js')).usePlanningBatchMoves();
  app = createApp({
    setup() {
      handle = usePlanningSelectionKeys();
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
}

const row = (code) => document.querySelector(`[data-row="${code}"]`);
const key = (target, name, extra = {}) => ({
  target,
  key: name,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  preventDefault: vi.fn(),
  ...extra,
});
const press = (name, extra = {}) => {
  const e = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...extra });
  document.activeElement.dispatchEvent(e);
  return e;
};

describe('the Planning selection keys', () => {
  afterEach(() => {
    app?.unmount();
    overlay?.close({ restore: false });
    if (sheet) sheet.sheetOpen.value = false;
    document.body.innerHTML = '';
  });

  it('toggles the focused row with X', async () => {
    await load();
    const e = key(row('DEV-0009'), 'x');
    handle.onKeydown(e);
    expect(selection.selected.value).toEqual(['DEV-0009']);
    expect(e.preventDefault).toHaveBeenCalled();
    handle.onKeydown(key(row('DEV-0009'), 'x'));
    expect(selection.count.value).toBe(0);
  });

  it('selects nothing with X on a closed sprint row', async () => {
    await load();
    handle.onKeydown(key(row('DEV-0012'), 'x'));
    expect(selection.count.value).toBe(0);
  });

  it('selects the unselected row and the next one with Shift+Down and moves focus there', async () => {
    await load();
    row('DEV-0009').focus();
    handle.onKeydown(key(row('DEV-0009'), 'ArrowDown', { shiftKey: true }));
    expect(selection.selected.value).toEqual(['DEV-0009', 'DEV-0010']);
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it('extends the selection upward with Shift+Up', async () => {
    await load();
    handle.onKeydown(key(row('DEV-0011'), 'x'));
    row('DEV-0011').focus();
    handle.onKeydown(key(row('DEV-0011'), 'ArrowUp', { shiftKey: true }));
    expect(selection.selected.value).toEqual(['DEV-0010', 'DEV-0011']);
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it('adds nothing and keeps focus with Shift+Down on the last row and Shift+Up on the first', async () => {
    await load();
    row('DEV-0011').focus();
    handle.onKeydown(key(row('DEV-0011'), 'ArrowDown', { shiftKey: true }));
    expect(selection.count.value).toBe(0);
    expect(document.activeElement).toBe(row('DEV-0011'));
    row('DEV-0009').focus();
    handle.onKeydown(key(row('DEV-0009'), 'ArrowUp', { shiftKey: true }));
    expect(selection.count.value).toBe(0);
    expect(document.activeElement).toBe(row('DEV-0009'));
  });

  it('selects the rows of the focused row group with Mod+A and stops the browser select-all', async () => {
    await load();
    const e = key(row('DEV-0009'), 'a', { ctrlKey: true });
    handle.onKeydown(e);
    expect(selection.selected.value).toEqual(['DEV-0009', 'DEV-0010']);
    expect(e.preventDefault).toHaveBeenCalled();
  });

  it('leaves Mod+A alone in a field outside a row', async () => {
    await load();
    const e = key(document.getElementById('filter'), 'a', { metaKey: true });
    handle.onKeydown(e);
    expect(selection.count.value).toBe(0);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it('does nothing for a key with Alt held, a plain arrow or another key', async () => {
    await load();
    for (const e of [
      key(row('DEV-0009'), 'x', { altKey: true }),
      key(row('DEV-0009'), 'ArrowDown'),
      key(row('DEV-0009'), 'q'),
    ]) {
      handle.onKeydown(e);
      expect(e.preventDefault).not.toHaveBeenCalled();
    }
    expect(selection.count.value).toBe(0);
  });

  it('does nothing for a viewer', async () => {
    await load({ canWrite: false });
    const e = key(row('DEV-0009'), 'x');
    handle.onKeydown(e);
    expect(selection.count.value).toBe(0);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });
});

describe('the Planning selection keys while a batch moves the selection', () => {
  afterEach(() => {
    app?.unmount();
    document.body.innerHTML = '';
  });

  it('ignores X, Shift+Down and Mod+A, and works again once the batch ends', async () => {
    await load();
    batch.progress.value = { done: 1, total: 2 };
    for (const e of [
      key(row('DEV-0009'), 'x'),
      key(row('DEV-0009'), 'ArrowDown', { shiftKey: true }),
      key(row('DEV-0009'), 'a', { ctrlKey: true }),
    ]) {
      handle.onKeydown(e);
      expect(e.preventDefault).not.toHaveBeenCalled();
    }
    expect(selection.count.value).toBe(0);
    batch.progress.value = null;
    handle.onKeydown(key(row('DEV-0009'), 'x'));
    expect(selection.selected.value).toEqual(['DEV-0009']);
  });

  it('leaves Escape alone and keeps the selection', async () => {
    await load();
    selection.toggle('DEV-0009');
    batch.progress.value = { done: 1, total: 2 };
    row('DEV-0009').focus();
    const e = press('Escape');
    expect(e.defaultPrevented).toBe(false);
    expect(selection.count.value).toBe(1);
    batch.progress.value = null;
    expect(press('Escape').defaultPrevented).toBe(true);
    expect(selection.count.value).toBe(0);
  });
});

describe('the Escape key of the Planning selection', () => {
  afterEach(() => {
    app?.unmount();
    overlay?.close({ restore: false });
    if (sheet) sheet.sheetOpen.value = false;
    document.body.innerHTML = '';
  });

  it('clears the selection and stops the key before a document listener sees it', async () => {
    await load();
    selection.toggle('DEV-0009');
    const seen = vi.fn();
    document.addEventListener('keydown', seen);
    row('DEV-0009').focus();
    const e = press('Escape');
    document.removeEventListener('keydown', seen);
    expect(selection.count.value).toBe(0);
    expect(e.defaultPrevented).toBe(true);
    expect(seen).not.toHaveBeenCalled();
  });

  it('clears the selection first when the filter field has focus', async () => {
    await load();
    selection.toggle('DEV-0009');
    document.getElementById('filter').focus();
    press('Escape');
    expect(selection.count.value).toBe(0);
  });

  it('leaves the selection and the key alone in a field of the ticket drawer', async () => {
    await load();
    selection.toggle('DEV-0009');
    document.getElementById('title').focus();
    const e = press('Escape');
    expect(selection.count.value).toBe(1);
    expect(e.defaultPrevented).toBe(false);
  });

  it('leaves the selection and the key alone in an editor of the ticket drawer', async () => {
    await load();
    selection.toggle('DEV-0009');
    document.getElementById('editor').focus();
    const e = press('Escape');
    expect(selection.count.value).toBe(1);
    expect(e.defaultPrevented).toBe(false);
  });

  it('leaves the selection and the key alone in a text field other than the filter', async () => {
    await load();
    selection.toggle('DEV-0009');
    document.getElementById('note').focus();
    const e = press('Escape');
    expect(selection.count.value).toBe(1);
    expect(e.defaultPrevented).toBe(false);
  });

  it('leaves the selection and the key alone while a menu is open', async () => {
    await load();
    selection.toggle('DEV-0009');
    const menu = document.createElement('div');
    menu.dataset.popover = 'menu';
    document.body.append(menu);
    const e = press('Escape');
    expect(selection.count.value).toBe(1);
    expect(e.defaultPrevented).toBe(false);
  });

  it('leaves the selection and the key alone while a dialog is open', async () => {
    await load();
    selection.toggle('DEV-0009');
    overlay.open('shortcuts');
    const e = press('Escape');
    expect(selection.count.value).toBe(1);
    expect(e.defaultPrevented).toBe(false);
  });

  it('leaves the selection and the key alone while the Epics sheet is open', async () => {
    await load();
    selection.toggle('DEV-0009');
    sheet.sheetOpen.value = true;
    const e = press('Escape');
    expect(selection.count.value).toBe(1);
    expect(e.defaultPrevented).toBe(false);
  });

  it('leaves the key alone with an empty selection', async () => {
    await load();
    const e = press('Escape');
    expect(e.defaultPrevented).toBe(false);
  });

  it('stops listening once the page unmounts', async () => {
    await load();
    selection.toggle('DEV-0009');
    app.unmount();
    press('Escape');
    expect(selection.count.value).toBe(1);
  });
});
