import { computed, ref, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { matchesText } from '@/ticketText.js';

// The Planning page's filter text, kept apart from the board's. It lasts until the page is reloaded.
const text = ref('');
const query = computed(() => text.value.trim().toLowerCase());
const isFiltering = computed(() => query.value !== '');

// How long typing pauses before the number of matches is announced.
const ANNOUNCE_DELAY = 500;
let watching = false;
let timer = 0;

/**
 * The filter of the Planning page. A group's rows narrow to the tickets whose code or title contain the text, while
 * the group's totals and planning order stay those of the whole group.
 * @returns {{
 *   text: import('vue').Ref<string>,
 *   isFiltering: import('vue').ComputedRef<boolean>,
 *   shownRowsFor: (group: { code: string }) => object[],
 *   matchText: (group: { code: string }) => string,
 *   placeAmongShown: (code: string, group: { code: string }, shownIndex: number) => number | null,
 *   onFieldKeydown: (e: KeyboardEvent) => void,
 * }} The filter text, whether it is set, a group's rows that match, the words for how many do, and the place in the
 *   whole group of a ticket put at an index among the shown rows, or null when the group shows no other row, and the
 *   keydown handler of the filter field.
 */
export function usePlanningFilter() {
  const { closed, rowsFor, groupsInOrder } = usePlanningGroups();
  const { closedOpen } = usePlanningCollapse();
  const { announce } = useAnnounce();
  const { count } = useFormat();

  const shownRowsFor = (group) => rowsFor(group).filter((t) => matchesText(t, query.value));

  const matchText = (group) => `${shownRowsFor(group).length} of ${rowsFor(group).length} match`;

  // The shown rows and the whole group's rows, each without the ticket, so a place counts the others only.
  function placeAmongShown(code, group, shownIndex) {
    if (!isFiltering.value) return shownIndex;
    const others = shownRowsFor(group).filter((t) => t.code !== code);
    if (others.length === 0) return null;
    const whole = rowsFor(group).filter((t) => t.code !== code);
    const anchor = shownIndex > 0 ? others[Math.min(shownIndex, others.length) - 1] : others[0];
    const at = whole.findIndex((t) => t.code === anchor.code);
    return shownIndex > 0 ? at + 1 : at;
  }

  // Tells a screen reader how many tickets match once typing pauses.
  function announceMatches() {
    const groups = [...groupsInOrder(), ...(closedOpen.value ? closed.value : [])];
    const n = groups.reduce((sum, g) => sum + shownRowsFor(g).length, 0);
    announce(n === 0 ? 'No tickets match' : n === 1 ? '1 ticket matches' : `${count(n, 'ticket')} match`);
  }

  // Escape in the filter field with nothing to clear leaves the field.
  function onFieldKeydown(e) {
    if (e.key === 'Escape' && text.value === '' && !e.defaultPrevented) e.target.blur();
  }

  if (!watching) {
    watching = true;
    watch(text, () => {
      clearTimeout(timer);
      if (isFiltering.value) timer = setTimeout(announceMatches, ANNOUNCE_DELAY);
    });
  }

  return { text, isFiltering, shownRowsFor, matchText, placeAmongShown, onFieldKeydown };
}
