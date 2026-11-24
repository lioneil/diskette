import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useFilterMenus } from '@/composables/useFilterMenus.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

/**
 * Provides the filter menus and the count they produce, for the board's toolbar.
 *
 * @returns {{
 *   menus: import('vue').ComputedRef<{ key: string, label: string, options: { value: string, label: string, prio?: string, handle?: string, nobody?: boolean, type?: string }[], noDataText?: string }[]>,
 *   anyMenuFilter: import('vue').ComputedRef<boolean>,
 *   filtering: import('vue').ComputedRef<boolean>,
 *   count: import('vue').ComputedRef<string>,
 *   shown: import('vue').ComputedRef<number>,
 *   clear: () => void,
 * }} The menus with the values each offers (those on the board now, epics left out while the board hides them, plus
 *   any chosen earlier that no ticket has any more, and the Sprint menu only while sprints are on), whether any menu has
 *   a value chosen, whether the board is filtering by a menu or by text, the words for how many tickets show, the
 *   number of tickets that show, and the function that clears every menu.
 */
export const useBoardFilters = () => {
  const { tickets } = useBoard();
  const { filters, filtering, viewColumns, DEFAULT_FILTERS } = useBoardView();
  const { buildMenus } = useFilterMenus();
  const { isOnBoard } = useBoardEpics();
  const { isUsingSprints } = useSprintsSetting();

  const onBoard = computed(() => tickets.value.filter(isOnBoard));

  /** @type {import('vue').ComputedRef<('type' | 'priority' | 'assignee' | 'label' | 'sprint')[]>} */
  const keys = computed(() =>
    isUsingSprints.value
      ? ['type', 'priority', 'assignee', 'label', 'sprint']
      : ['type', 'priority', 'assignee', 'label'],
  );
  const menus = computed(() => buildMenus(onBoard.value, filters, keys.value));

  const anyMenuFilter = computed(() => Object.keys(DEFAULT_FILTERS).some((k) => filters[k].length));

  const total = computed(() => {
    const names = new Set(viewColumns.value.map((c) => c.name));
    return onBoard.value.filter((t) => names.has(t.column)).length;
  });
  const shown = computed(() => viewColumns.value.reduce((n, c) => n + c.tickets.length, 0));
  const count = computed(() =>
    filtering.value ? `${shown.value} of ${total.value} tickets` : `${total.value} tickets`,
  );

  const clear = () => {
    for (const k of Object.keys(DEFAULT_FILTERS)) filters[k] = [];
  };

  return { menus, anyMenuFilter, filtering, count, shown, clear };
};
