import { computed, ref } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useTicketMatch } from '@/composables/useTicketMatch.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useTicketView } from '@/composables/useTicketView.js';

// The Planning page's filter text, kept apart from the board's. It lasts until the page is reloaded.
// The Planning page's filter text, kept apart from the board's. It lasts until the page is reloaded.
const text = ref('');
const query = computed(() => text.value.trim().toLowerCase());

/**
 * The rows of the Planning page's groups under its filter text, its menus and its sort. A group's rows narrow to the
 * tickets that pass the text and every menu, ordered by the sort with the resolved tickets last while Done last is on,
 * while the group's totals and planning order stay those of the whole group.
 *
 * @returns {{
 *   text: import('vue').Ref<string>,
 *   isFiltering: import('vue').ComputedRef<boolean>,
 *   viewRowsFor: (group: { code: string }) => object[],
 *   shownRowsFor: (group: { code: string }) => object[],
 *   matchText: (group: { code: string }) => string,
 *   partOf: (code: string, group: { code: string }, rows: object[]) => { rows: object[], offset: number },
 *   placeAmong: (code: string, group: { code: string }, rows: object[], index: number) => number | null,
 *   placeAmongShown: (code: string, group: { code: string }, shownIndex: number) => number | null,
 *   countShown: (groups: { code: string }[]) => number,
 *   doneFrom: (rows: object[]) => number,
 *   clearAll: () => void,
 *   onFieldKeydown: (e: KeyboardEvent) => void,
 * }} The filter text, whether the text or any menu filters, a group's rows in the order of the view, the view's rows
 *   that pass the text and the menus, the words for how many do (empty for a group with no tickets), the rows of a
 *   ticket's own part (open or done) with where that part starts, the place in the group's planning order of a ticket
 *   put at an index among given rows or among the shown rows (null when its part has no other row), how many rows
 *   groups show, the index of the first resolved row among rows while Done last is on (else -1), the function that
 *   empties the text and every menu, and the keydown handler of the filter field.
 */
export const usePlanningFilter = () => {
  const { rowsFor } = usePlanningGroups();
  const { tickets, columns } = useBoard();
  const { matchesText } = useTicketMatch();
  const { matchesFilters } = useTicketView();
  const { filters, sort, anyMenuFilter, clear, orderRows } = usePlanningView();

  const resolved = computed(() => new Set(columns.value.filter((c) => c.resolved).map((c) => c.name)));
  const isResolved = (t) => resolved.value.has(t.column);
  const isFiltering = computed(() => query.value !== '' || anyMenuFilter.value);

  const viewRowsFor = (group) => orderRows(rowsFor(group), isResolved);

  const shownRowsFor = (group) =>
    viewRowsFor(group).filter((t) => matchesText(t, query.value) && matchesFilters(t, filters));

  const matchText = (group) =>
    rowsFor(group).length ? `${shownRowsFor(group).length} of ${rowsFor(group).length} match` : '';

  // The rows of the ticket's own part (open or done) among rows, and where that part starts in rows. With Done last
  // off, the part is every row.
  const partOf = (code, group, rows) => {
    const card = tickets.value.find((t) => t.code === code);
    if (!sort.doneLast || !card) return { rows, offset: 0 };
    const done = isResolved(card);
    const offset = done ? rows.filter((t) => !isResolved(t)).length : 0;
    return { rows: rows.filter((t) => isResolved(t) === done), offset };
  };

  // The place in the group's rank order of a ticket put at index of rows, a view of the group that may include it.
  // The index is clamped into the ticket's part; the ticket goes right after the part row before it, or right before
  // the part's first row. Null when the part has no other row.
  const placeAmong = (code, group, rows, index) => {
    const { rows: part, offset } = partOf(
      code,
      group,
      rows.filter((t) => t.code !== code),
    );
    if (part.length === 0) return null;
    const p = Math.min(Math.max(index - offset, 0), part.length);
    const whole = rowsFor(group).filter((t) => t.code !== code);
    const anchor = p > 0 ? part[p - 1] : part[0];
    const at = whole.findIndex((t) => t.code === anchor.code);
    return p > 0 ? at + 1 : at;
  };

  const placeAmongShown = (code, group, shownIndex) => placeAmong(code, group, shownRowsFor(group), shownIndex);

  // The index of the first resolved row of rows (already ordered with the resolved last) while Done last is on.
  const doneFrom = (rows) => (sort.doneLast ? rows.findIndex(isResolved) : -1);

  const countShown = (groups) => groups.reduce((total, g) => total + shownRowsFor(g).length, 0);

  const clearAll = () => {
    text.value = '';
    clear();
  };

  // Escape in the filter field with nothing to clear leaves the field.
  const onFieldKeydown = (e) => {
    if (e.key === 'Escape' && text.value === '' && !e.defaultPrevented) e.target.blur();
  };

  return {
    text,
    isFiltering,
    viewRowsFor,
    shownRowsFor,
    matchText,
    partOf,
    placeAmong,
    placeAmongShown,
    countShown,
    doneFrom,
    clearAll,
    onFieldKeydown,
  };
};
