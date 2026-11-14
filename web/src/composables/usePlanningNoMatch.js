import { computed } from 'vue';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

/**
 * Says whether the Planning page's search and filters leave no ticket in any group it shows, so the page can say so
 * above the groups. Closed sprints count only while their group is open. A page whose groups hold no tickets has
 * nothing to filter and says nothing.
 *
 * @returns {{
 *   shown: import('vue').ComputedRef<boolean>,
 *   clearAll: () => void,
 * }} Whether the no-match message shows, and the function that empties the search text and every menu.
 */
export const usePlanningNoMatch = () => {
  const { isFiltering, countShown, clearAll } = usePlanningFilter();
  const { groupsInOrder, closed, rowsFor } = usePlanningGroups();
  const { closedOpen } = usePlanningCollapse();

  const shown = computed(() => {
    const groups = [...groupsInOrder(), ...(closedOpen.value ? closed.value : [])];
    return isFiltering.value && groups.some((g) => rowsFor(g).length) && countShown(groups) === 0;
  });

  return { shown, clearAll };
};
