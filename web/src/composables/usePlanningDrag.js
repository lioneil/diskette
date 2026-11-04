import { ref } from 'vue';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

// The drag in progress, shared by every group of the page: the ticket and the codes of the group it came from and the
// group it is over.
const drag = ref(null);

/**
 * The state of a ticket being dragged between the groups of the Planning page, which the headings of the groups it
 * leaves and enters read to show the tally the drop would produce.
 *
 * @returns {{
 *   drag: import('vue').Ref<{ code: string, from: string, to: string } | null>,
 *   begin: (code: string, from: string) => void,
 *   over: (to: string) => void,
 *   end: () => void,
 *   shownTally: (group: { code: string }, rows: object[]) => { text: string, would: boolean },
 * }} The drag, or null when none is in progress; start a drag of a ticket out of a group; move it over a group; end
 *   it; and the tally a group's heading shows, with whether it is the tally after the drop.
 */
export const usePlanningDrag = () => {
  const { tally, tallyAfter } = usePlanningGroups();

  const begin = (code, from) => {
    drag.value = { code, from, to: from };
  };

  const over = (to) => {
    if (drag.value) drag.value = { ...drag.value, to };
  };

  const end = () => {
    drag.value = null;
  };

  const shownTally = (group, rows) => {
    const current = drag.value;
    const involved =
      current && current.from !== current.to && (group.code === current.from || group.code === current.to);
    return involved ? { text: tallyAfter(group, current.code), would: true } : { text: tally(rows), would: false };
  };

  return { drag, begin, over, end, shownTally };
};
