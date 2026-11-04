import { computed, ref } from 'vue';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useTicketMatch } from '@/composables/useTicketMatch.js';

// The Planning page's filter text, kept apart from the board's. It lasts until the page is reloaded.
const text = ref('');
const query = computed(() => text.value.trim().toLowerCase());
const isFiltering = computed(() => query.value !== '');

/**
 * The filter of the Planning page. A group's rows narrow to the tickets whose code or title contain the text, while
 * the group's totals and planning order stay those of the whole group.
 *
 * @returns {{
 *   text: import('vue').Ref<string>,
 *   isFiltering: import('vue').ComputedRef<boolean>,
 *   shownRowsFor: (group: { code: string }) => object[],
 *   matchText: (group: { code: string }) => string,
 *   placeAmongShown: (code: string, group: { code: string }, shownIndex: number) => number | null,
 *   onFieldKeydown: (e: KeyboardEvent) => void,
 * }} The filter text, whether it is set, a group's rows that match, the words for how many do (empty for a group with
 *   no tickets), and the place in the whole group of a ticket put at an index among the shown rows, or null when the
 *   group shows no other row, and the keydown handler of the filter field.
 */
export const usePlanningFilter = () => {
  const { rowsFor } = usePlanningGroups();
  const { matchesText } = useTicketMatch();

  const shownRowsFor = (group) => rowsFor(group).filter((t) => matchesText(t, query.value));

  const matchText = (group) =>
    rowsFor(group).length ? `${shownRowsFor(group).length} of ${rowsFor(group).length} match` : '';

  // The shown rows and the whole group's rows, each without the ticket, so a place counts the others only.
  const placeAmongShown = (code, group, shownIndex) => {
    if (!isFiltering.value) return shownIndex;
    const others = shownRowsFor(group).filter((t) => t.code !== code);
    if (others.length === 0) return null;
    const whole = rowsFor(group).filter((t) => t.code !== code);
    const anchor = shownIndex > 0 ? others[Math.min(shownIndex, others.length) - 1] : others[0];
    const at = whole.findIndex((t) => t.code === anchor.code);
    return shownIndex > 0 ? at + 1 : at;
  };

  // Escape in the filter field with nothing to clear leaves the field.
  const onFieldKeydown = (e) => {
    if (e.key === 'Escape' && text.value === '' && !e.defaultPrevented) e.target.blur();
  };

  return { text, isFiltering, shownRowsFor, matchText, placeAmongShown, onFieldKeydown };
};
