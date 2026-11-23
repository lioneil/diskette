// @vitest-environment happy-dom
import { computed, nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

const ticket = (code, extra = {}) => ({ code, title: code, column: 'todo', ...extra });

// A fresh copy of the modules each time, since the view is restored when they load.
async function load() {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done', resolved: true }] };
  useBoard().tickets.value = [ticket('A-1', { type: 'bug' }), ticket('A-2', { type: 'task' })];
  await nextTick();
  const { useFilterSortMenu } = await import('@/composables/useFilterSortMenu.js');
  const { usePlanningView } = await import('@/composables/usePlanningView.js');
  const { useTicketView } = await import('@/composables/useTicketView.js');
  return { menu: useFilterSortMenu(usePlanningView()), view: usePlanningView(), NONE: useTicketView().NONE };
}

describe('useFilterSortMenu', () => {
  it('lists a row per menu, then Sort', async () => {
    const { menu } = await load();
    expect(menu.items.value.map((i) => (i.separator ? '-' : i.key))).toEqual([
      'menu:type',
      'menu:priority',
      'menu:assignee',
      'menu:label',
      'menu:column',
      'menu:epic',
      '-',
      'menu:sort',
    ]);
    expect(menu.count.value).toBe(0);
  });

  it('toggles a value in its menu', async () => {
    const { menu, view } = await load();
    menu.pick('type:bug');
    expect(view.filters.type).toEqual(['bug']);
    menu.pick('type:bug');
    expect(view.filters.type).toEqual([]);
  });

  it('toggles Unassigned', async () => {
    const { menu, view, NONE } = await load();
    menu.pick(`assignee:${NONE}`);
    expect(view.filters.assignee).toEqual([NONE]);
  });

  it('passes sort keys to the sort', async () => {
    const { menu, view } = await load();
    menu.pick('updated');
    expect(view.sort.field).toBe('updated');
    expect(view.sort.direction).toBe('desc');
  });

  it('marks the chosen values and counts the menus with a choice', async () => {
    const { menu } = await load();
    menu.pick('type:bug');
    const row = menu.items.value.find((i) => i.key === 'menu:type');
    expect(row.badge).toBe('1');
    expect(row.submenu.find((o) => o.key === 'type:bug').checked).toBe(true);
    expect(row.submenu.find((o) => o.key === 'type:task').checked).toBe(false);
  });

  it('offers Clear filters while a menu has a choice', async () => {
    const { menu, view } = await load();
    menu.pick('type:bug');
    expect(menu.items.value.at(-1).key).toBe('clear');
    expect(menu.count.value).toBe(1);
    menu.pick('clear');
    expect(Object.values(view.filters).every((v) => v.length === 0)).toBe(true);
    expect(menu.items.value.some((i) => i.key === 'clear')).toBe(false);
  });

  it('adds the extra rows after the sort', async () => {
    const { view } = await load();
    const { useFilterSortMenu } = await import('@/composables/useFilterSortMenu.js');
    const row = { key: 'archived', label: 'Show archived', role: 'menuitemcheckbox', checked: false };
    const menu = useFilterSortMenu({ ...view, extraItems: computed(() => [row]), pickExtra: vi.fn() });
    menu.pick('type:bug');
    const keys = menu.items.value.map((i) => (i.separator ? '-' : i.key));
    expect(keys.slice(keys.indexOf('menu:sort'))).toEqual(['menu:sort', '-', 'archived', '-', 'clear']);
  });

  it("sends an extra row's pick to pickExtra", async () => {
    const { view } = await load();
    const { useFilterSortMenu } = await import('@/composables/useFilterSortMenu.js');
    const pickExtra = vi.fn();
    const pickSort = vi.fn();
    const row = { key: 'archived', label: 'Show archived', role: 'menuitemcheckbox', checked: false };
    const menu = useFilterSortMenu({ ...view, pickSort, extraItems: computed(() => [row]), pickExtra });
    menu.pick('archived');
    expect(pickExtra).toHaveBeenCalledTimes(1);
    expect(pickExtra).toHaveBeenCalledWith('archived');
    expect(pickSort).not.toHaveBeenCalled();
  });

  it('toggles only the value after the first colon', async () => {
    const { view } = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    const { useFilterSortMenu } = await import('@/composables/useFilterSortMenu.js');
    useBoard().tickets.value = [ticket('A-1', { labels: ['area:web'] })];
    await nextTick();
    const pickSort = vi.fn();
    const menu = useFilterSortMenu({ ...view, pickSort });
    menu.pick('label:area:web');
    expect(view.filters.label).toEqual(['area:web']);
    expect(pickSort).not.toHaveBeenCalled();
  });
});
