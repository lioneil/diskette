// @vitest-environment happy-dom
import { effectScope, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const open = vi.hoisted(() => vi.fn());
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open }) }));
vi.mock('@/composables/useAnnounce.js', () => ({ useAnnounce: () => ({ announce: vi.fn() }) }));

const columns = [{ name: 'todo' }];
const ticket = (code, sprint) => ({ code, title: code, column: 'todo', type: 'task', priority: 'Medium', sprint });
const event = (extra = {}) => ({ ctrlKey: false, metaKey: false, shiftKey: false, preventDefault: vi.fn(), ...extra });

/** @type {import('vue').EffectScope} */
let scope;

beforeEach(() => {
  vi.clearAllMocks();
  scope = effectScope();
});

afterEach(() => {
  scope.stop();
  vi.useRealTimers();
});

// A fresh copy of the modules each time, since the selection is made once when the module loads.
async function load() {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns, can_write: true };
  useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active' }];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = [
    ticket('DEV-0001', 'SPRINT-0002'),
    ticket('DEV-0002', 'SPRINT-0002'),
    ticket('DEV-0003', 'SPRINT-0002'),
  ];
  await nextTick();
  const { usePlanningRowSelect } = await import('@/composables/usePlanningRowSelect.js');
  const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
  const { usePlanningBatchMoves } = await import('@/composables/usePlanningBatchMoves.js');
  return {
    row: (code, isSelectable = true) => scope.run(() => usePlanningRowSelect(code, () => isSelectable)),
    selection: usePlanningSelection(),
    batch: usePlanningBatchMoves(),
  };
}

describe('a Planning row', () => {
  it('opens the ticket on a plain click and selects nothing', async () => {
    const { row, selection } = await load();
    row('DEV-0001').onClick(event());
    expect(open).toHaveBeenCalledWith('DEV-0001');
    expect(selection.count.value).toBe(0);
  });

  it('toggles on a Ctrl click without opening', async () => {
    const { row, selection } = await load();
    row('DEV-0001').onClick(event({ ctrlKey: true }));
    expect(selection.selected.value).toEqual(['DEV-0001']);
    expect(open).not.toHaveBeenCalled();
  });

  it('toggles on a Meta click', async () => {
    const { row, selection } = await load();
    row('DEV-0002').onClick(event({ metaKey: true }));
    expect(selection.selected.value).toEqual(['DEV-0002']);
  });

  it('extends from the last toggled row on a Shift click', async () => {
    const { row, selection } = await load();
    row('DEV-0001').onClick(event({ ctrlKey: true }));
    row('DEV-0003').onClick(event({ shiftKey: true }));
    expect(selection.selected.value).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003']);
  });

  it('selects the one row on a Shift click with no anchor', async () => {
    const { row, selection } = await load();
    row('DEV-0002').onClick(event({ shiftKey: true }));
    expect(selection.selected.value).toEqual(['DEV-0002']);
  });

  it('opens the ticket on a Ctrl or Shift click when the row is not selectable', async () => {
    const { row, selection } = await load();
    row('DEV-0001', false).onClick(event({ ctrlKey: true }));
    row('DEV-0002', false).onClick(event({ shiftKey: true }));
    expect(open).toHaveBeenCalledTimes(2);
    expect(selection.count.value).toBe(0);
  });

  it('keeps a Shift mousedown from selecting text only on a selectable row', async () => {
    const { row } = await load();
    const selectable = event({ shiftKey: true });
    row('DEV-0001').onMousedown(selectable);
    expect(selectable.preventDefault).toHaveBeenCalled();
    const fixed = event({ shiftKey: true });
    row('DEV-0001', false).onMousedown(fixed);
    expect(fixed.preventDefault).not.toHaveBeenCalled();
    const plain = event();
    row('DEV-0001').onMousedown(plain);
    expect(plain.preventDefault).not.toHaveBeenCalled();
  });

  it('extends from the last toggled row on a Shift click of the checkbox and keeps its box checked', async () => {
    const { row, selection } = await load();
    row('DEV-0001').onCheckboxClick({ shiftKey: false, target: { checked: true } });
    const target = { checked: false };
    row('DEV-0003').onCheckboxClick({ shiftKey: true, target });
    expect(selection.selected.value).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003']);
    expect(target.checked).toBe(true);
  });

  it('toggles from the checkbox click and reports its state', async () => {
    const { row } = await load();
    const r = row('DEV-0001');
    expect(r.isSelected.value).toBe(false);
    expect(r.isSelecting.value).toBe(false);
    r.onCheckboxClick({ shiftKey: false, target: { checked: true } });
    expect(r.isSelected.value).toBe(true);
    expect(r.isSelecting.value).toBe(true);
    expect(row('DEV-0002').isSelected.value).toBe(false);
  });

  it('binds the long press handlers only on a selectable row', async () => {
    const { row } = await load();
    expect(row('DEV-0001', false).pressAttrs.value).toEqual({});
    expect(Object.keys(row('DEV-0001').pressAttrs.value).sort()).toEqual(
      [
        'onClickCapture',
        'onContextmenuCapture',
        'onPointercancel',
        'onPointerdown',
        'onPointermove',
        'onPointerup',
        'onTouchend',
      ].sort(),
    );
  });

  it('toggles the row when a touch is held for half a second', async () => {
    vi.useFakeTimers();
    const { row, selection } = await load();
    const r = row('DEV-0002');
    r.pressAttrs.value.onPointerdown({ pointerType: 'touch', pointerId: 1, clientX: 5, clientY: 5 });
    vi.advanceTimersByTime(500);
    expect(selection.selected.value).toEqual(['DEV-0002']);
  });

  describe('while a batch moves the selection', () => {
    it('ignores a Ctrl click, a Shift click and a long press, and opens on a plain click', async () => {
      vi.useFakeTimers();
      const { row, selection, batch } = await load();
      row('DEV-0001').onClick(event({ ctrlKey: true }));
      batch.progress.value = { done: 1, total: 2 };
      row('DEV-0002').onClick(event({ ctrlKey: true }));
      row('DEV-0003').onClick(event({ shiftKey: true }));
      row('DEV-0003').pressAttrs.value.onPointerdown({ pointerType: 'touch', pointerId: 1, clientX: 5, clientY: 5 });
      vi.advanceTimersByTime(500);
      expect(selection.selected.value).toEqual(['DEV-0001']);
      row('DEV-0002').onClick(event());
      expect(open).toHaveBeenCalledWith('DEV-0002');
    });

    it('tells the row a batch is running, for its checkbox', async () => {
      const { row, batch } = await load();
      const r = row('DEV-0001');
      expect(r.isBusy.value).toBe(false);
      batch.progress.value = { done: 1, total: 2 };
      expect(r.isBusy.value).toBe(true);
    });

    it('works again once the batch ends', async () => {
      const { row, selection, batch } = await load();
      batch.progress.value = { done: 1, total: 2 };
      row('DEV-0002').onClick(event({ ctrlKey: true }));
      batch.progress.value = null;
      row('DEV-0002').onClick(event({ ctrlKey: true }));
      expect(selection.selected.value).toEqual(['DEV-0002']);
    });
  });
});
