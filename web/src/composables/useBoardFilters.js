import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useFormat } from '@/composables/useFormat.js';
import { useTicketView } from '@/composables/useTicketView.js';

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
 *   any chosen earlier that no ticket has any more), whether any menu has a value chosen, whether the board is
 *   filtering by a menu or by text, the words for how many tickets show, the number of tickets that show, and the
 *   function that clears every menu.
 */
export const useBoardFilters = () => {
  const { tickets } = useBoard();
  const { filters, filtering, viewColumns, DEFAULT_FILTERS } = useBoardView();
  const { NONE, PRIORITY_RANK, menuValues } = useTicketView();
  const { cap } = useFormat();
  const { isOnBoard } = useBoardEpics();

  const onBoard = computed(() => tickets.value.filter(isOnBoard));

  const values = (key, pick) => menuValues(onBoard.value, filters[key], pick);

  const byName = (a, b) => a.localeCompare(b);
  const menus = computed(() => [
    {
      key: 'type',
      label: 'Type',
      noDataText: 'No types',
      options: values('type', (t) => [t.type])
        .sort(byName)
        .map((v) => ({ value: v, label: cap(v), type: v })),
    },
    {
      key: 'priority',
      label: 'Priority',
      noDataText: 'No priorities',
      options: values('priority', (t) => [t.priority])
        .sort((a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99))
        .map((v) => ({ value: v, label: v, prio: v.toLowerCase() })),
    },
    {
      key: 'assignee',
      label: 'Assignee',
      options: [
        ...values('assignee', (t) => [t.assignee])
          .sort(byName)
          .map((v) => ({ value: v, label: v, handle: v })),
        { value: NONE, label: 'Unassigned', nobody: true },
      ],
    },
    {
      key: 'label',
      label: 'Label',
      noDataText: 'No labels',
      options: values('label', (t) => t.labels ?? [])
        .sort(byName)
        .map((v) => ({ value: v, label: v })),
    },
    {
      key: 'sprint',
      label: 'Sprint',
      options: [
        ...values('sprint', (t) => [t.sprint])
          .sort(byName)
          .map((v) => ({ value: v, label: v })),
        { value: NONE, label: 'No sprint' },
      ],
    },
  ]);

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
