import { useBoard } from '@/composables/useBoard.js';
import { useDueDate } from '@/composables/useDueDate.js';
import { useFormat } from '@/composables/useFormat.js';
import { useTicketView } from '@/composables/useTicketView.js';

/**
 * @typedef {{ value: string, label: string, prio?: string, handle?: string, nobody?: boolean, type?: string, pinned?: boolean, resolved?: boolean, separator?: boolean }} MenuOption
 * @typedef {{ key: string, label: string, options: MenuOption[], noDataText?: string, searchable?: boolean, searchAriaLabel?: string, selectAll?: boolean }} FilterMenu
 */

// Orders two names alphabetically.
const byName = (a, b) => a.localeCompare(b);

/**
 * Provides the function that builds the filter menus a page offers.
 *
 * @returns {{
 *   buildMenus: (
 *     tickets: object[],
 *     filters: Record<string, string[]>,
 *     keys: ('type' | 'priority' | 'assignee' | 'label' | 'due' | 'sprint' | 'column')[],
 *     options?: { columns?: string[] },
 *   ) => FilterMenu[],
 * }} The function that gives one menu per key, in the order of the keys. Each menu offers the values the tickets
 *   have plus any chosen earlier that no ticket has any more; the Due menu has a Select all row and offers Overdue,
 *   those dates in date order and No due date, with a separator between the three; the Column menu offers the given columns, then any chosen column that is not among them.
 */
export const useFilterMenus = () => {
  const { NONE, OVERDUE, PRIORITY_RANK, menuValues } = useTicketView();
  const { cap, formatDay } = useFormat();
  const { isDay } = useDueDate();
  const { columnTitle } = useBoard();

  const buildMenus = (tickets, filters, keys, options = {}) => {
    const values = (key, pick) => menuValues(tickets, filters[key], pick);
    const builders = {
      type: () => ({
        key: 'type',
        label: 'Type',
        noDataText: 'No types',
        options: values('type', (t) => [t.type])
          .sort(byName)
          .map((v) => ({ value: v, label: cap(v), type: v })),
      }),
      priority: () => ({
        key: 'priority',
        label: 'Priority',
        noDataText: 'No priorities',
        options: values('priority', (t) => [t.priority])
          .sort((a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99))
          .map((v) => ({ value: v, label: v, prio: v.toLowerCase() })),
      }),
      assignee: () => ({
        key: 'assignee',
        label: 'Assignee',
        searchable: true,
        searchAriaLabel: 'Search assignees',
        options: [
          ...values('assignee', (t) => [t.assignee])
            .sort(byName)
            .map((v) => ({ value: v, label: v, handle: v })),
          { value: NONE, label: 'Unassigned', nobody: true, pinned: true },
        ],
      }),
      label: () => ({
        key: 'label',
        label: 'Label',
        searchable: true,
        searchAriaLabel: 'Search labels',
        noDataText: 'No labels',
        options: values('label', (t) => t.labels ?? [])
          .sort(byName)
          .map((v) => ({ value: v, label: v })),
      }),
      due: () => {
        const chosen = filters.due ?? [];
        // A value typed by hand that is not a day is offered only once chosen, so that it can be cleared.
        const dates = values('due', (t) => [t.due])
          .filter((v) => v !== OVERDUE && (isDay(v) || chosen.includes(v)))
          .sort(byName)
          .map((v) => ({ value: v, label: isDay(v) ? formatDay(v) : v }));
        return {
          key: 'due',
          label: 'Due',
          selectAll: true,
          options: [
            { value: OVERDUE, label: 'Overdue' },
            ...(dates.length ? [{ separator: true }, ...dates] : []),
            { separator: true },
            { value: NONE, label: 'No due date' },
          ],
        };
      },
      sprint: () => ({
        key: 'sprint',
        label: 'Sprint',
        searchable: true,
        searchAriaLabel: 'Search sprints',
        options: [
          ...values('sprint', (t) => [t.sprint])
            .sort(byName)
            .map((v) => ({ value: v, label: v })),
          { value: NONE, label: 'No sprint', pinned: true },
        ],
      }),
      column: () => {
        const names = options.columns ?? [];
        const gone = (filters.column ?? []).filter((v) => !names.includes(v));
        return {
          key: 'column',
          label: 'Column',
          options: [...names, ...gone].map((v) => ({ value: v, label: columnTitle(v) })),
        };
      },
    };
    return keys.map((key) => builders[key]());
  };

  return { buildMenus };
};
