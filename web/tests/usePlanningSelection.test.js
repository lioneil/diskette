// @vitest-environment happy-dom
import { effectScope, nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

const columns = [{ name: 'todo' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  ...extra,
});
const planned = { code: 'SPRINT-0003', state: 'planned' };
const active = { code: 'SPRINT-0002', state: 'active' };
const closed = { code: 'SPRINT-0001', state: 'closed' };

// A fresh copy of the modules each time, since the selection is made once when the module loads.
async function load({ canWrite = true, tickets } = {}) {
  vi.resetModules();
  localStorage.clear();
  const said = vi.fn();
  vi.doMock('@/composables/useAnnounce.js', () => ({ useAnnounce: () => ({ announce: said }) }));
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns, can_write: canWrite };
  useSprints().sprints.value = [active, planned, closed];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = tickets ?? [
    ticket('DEV-0009', { sprint: 'SPRINT-0002', points: 3 }),
    ticket('DEV-0010', { sprint: 'SPRINT-0002', points: 5 }),
    ticket('DEV-0011', { sprint: 'SPRINT-0003' }),
    ticket('DEV-0012', { sprint: 'SPRINT-0001', column: 'done', points: 2 }),
    ticket('DEV-0013'),
    ticket('DEV-0014'),
  ];
  await nextTick();
  const { usePlanningSelection } = await import('@/composables/usePlanningSelection.js');
  const { usePlanningCollapse } = await import('@/composables/usePlanningCollapse.js');
  const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
  return {
    usePlanningSelection,
    selection: usePlanningSelection(),
    collapse: usePlanningCollapse(),
    filter: usePlanningFilter(),
    said,
  };
}

describe('the Planning selection', () => {
  it('selects every shown row and no closed sprint ticket with Select all', async () => {
    const { selection, collapse } = await load();
    collapse.toggleClosed();
    collapse.toggle(closed);
    selection.selectAll();
    expect(selection.selected.value).toEqual(['DEV-0009', 'DEV-0010', 'DEV-0011', 'DEV-0013', 'DEV-0014']);
    expect(selection.count.value).toBe(5);
  });

  it('selects nothing when a closed sprint row is toggled', async () => {
    const { selection, collapse } = await load();
    collapse.toggleClosed();
    collapse.toggle(closed);
    selection.toggle('DEV-0012');
    expect(selection.count.value).toBe(0);
  });

  it('extends across the active sprint and the backlog in page order', async () => {
    const { selection } = await load();
    selection.toggle('DEV-0010');
    selection.extendTo('DEV-0013');
    expect(selection.selected.value).toEqual(['DEV-0010', 'DEV-0011', 'DEV-0013']);
  });

  it('drops the rows a filter hides', async () => {
    const { selection, filter } = await load();
    selection.selectAll();
    for (const t of (await import('@/composables/useBoard.js')).useBoard().tickets.value) {
      t.title = t.code === 'DEV-0009' ? 'Cart' : 'Other';
    }
    filter.text.value = 'cart';
    await nextTick();
    expect(selection.selected.value).toEqual(['DEV-0009']);
  });

  it('drops the rows of a group that collapses', async () => {
    const { selection, collapse } = await load();
    selection.selectAll();
    collapse.toggle(planned);
    await nextTick();
    expect(selection.selected.value).toEqual(['DEV-0009', 'DEV-0010', 'DEV-0013', 'DEV-0014']);
  });

  it('adds the points of the selected tickets and counts a ticket with none as 0', async () => {
    const { selection } = await load();
    selection.toggle('DEV-0009');
    selection.toggle('DEV-0010');
    selection.toggle('DEV-0011');
    expect(selection.text.value).toBe('3 selected · 8 points');
  });

  it('reads a single point in the singular', async () => {
    const { selection } = await load({ tickets: [ticket('DEV-0009', { sprint: 'SPRINT-0002', points: 1 })] });
    selection.toggle('DEV-0009');
    expect(selection.text.value).toBe('1 selected · 1 point');
  });

  it('clears the selection without a word when the scope that asked for it ends', async () => {
    const { selection, said, usePlanningSelection } = await load();
    const scope = effectScope();
    scope.run(() => usePlanningSelection({ clearOnLeave: true }));
    selection.toggle('DEV-0009');
    scope.stop();
    expect(selection.count.value).toBe(0);
    expect(said).toHaveBeenCalledTimes(1);
    expect(said).toHaveBeenLastCalledWith('DEV-0009 selected, 1 selected');
  });

  it('selects nothing for a viewer who cannot write', async () => {
    const { selection } = await load({ canWrite: false });
    selection.toggle('DEV-0009');
    selection.selectAll();
    expect(selection.count.value).toBe(0);
    expect(selection.canSelect.value).toBe(false);
  });

  it('selects the shown rows of one group', async () => {
    const { selection } = await load();
    selection.selectGroup(active);
    expect(selection.selected.value).toEqual(['DEV-0009', 'DEV-0010']);
  });

  it('announces each change', async () => {
    const { selection, said } = await load();
    selection.toggle('DEV-0009');
    expect(said).toHaveBeenLastCalledWith('DEV-0009 selected, 1 selected');
    selection.toggle('DEV-0010');
    selection.toggle('DEV-0010');
    expect(said).toHaveBeenLastCalledWith('DEV-0010 deselected, 1 selected');
    selection.extendTo('DEV-0011');
    expect(said).toHaveBeenLastCalledWith('3 selected');
    selection.selectAll();
    expect(said).toHaveBeenLastCalledWith('5 selected');
    selection.clear();
    expect(said).toHaveBeenLastCalledWith('Selection cleared');
  });

  it('announces selecting a group', async () => {
    const { selection, said } = await load();
    selection.selectGroup(active);
    expect(said).toHaveBeenLastCalledWith('2 selected');
  });

  it('says nothing when it clears an empty selection', async () => {
    const { selection, said } = await load();
    selection.clear();
    expect(said).not.toHaveBeenCalled();
  });
});
