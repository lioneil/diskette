import { ref } from 'vue';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

// The drag in progress, shared by every group of the page: the lifted ticket, every ticket going with it, and the codes
// of the group it came from and the group it is over.
/** @type {import('vue').Ref<{ code: string, from: string, to: string, codes: string[] } | null>} */
const drag = ref(null);

/**
 * The state of a ticket, or a selection of them, being dragged between the groups of the Planning page, which the
 * headings of the groups it leaves and enters read to show the tally the drop would produce.
 *
 * @returns {{
 *   drag: import('vue').Ref<{ code: string, from: string, to: string, codes: string[] } | null>,
 *   begin: (code: string, from: string, codes?: string[]) => void,
 *   over: (to: string) => void,
 *   end: () => void,
 *   isFaded: (code: string) => boolean,
 *   shownTally: (group: { code: string }, rows: object[]) => { text: string, would: boolean },
 * }} The drag, or null when none is in progress; start a drag of a ticket, with the codes that go with it, out of a
 *   group; move it over a group; end it; whether a row is faded because it goes with a selection drag; and the tally a
 *   group's heading shows, with whether it is the tally after the drop.
 */
export const usePlanningDrag = () => {
  const { tally, tallyAfter } = usePlanningGroups();

  const begin = (code, from, codes = [code]) => {
    drag.value = { code, from, to: from, codes };
  };

  const over = (to) => {
    if (drag.value) drag.value = { ...drag.value, to };
  };

  const end = () => {
    drag.value = null;
  };

  // Whether a row is faded because it goes with a drag of a selection.
  const isFaded = (code) => drag.value !== null && drag.value.codes.length > 1 && drag.value.codes.includes(code);

  const shownTally = (group, rows) => {
    const current = drag.value;
    const normal = tally(rows);
    if (!current) return { text: normal, would: false };
    const text = tallyAfter(group, current.codes, current.to);
    return text === normal ? { text: normal, would: false } : { text, would: true };
  };

  return { drag, begin, over, end, isFaded, shownTally };
};
