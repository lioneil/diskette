import { useBatchEdits } from '@/composables/useBatchEdits.js';
import { usePlanningBatch } from '@/composables/usePlanningBatch.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';

/**
 * Sets the priority or the assignee of the selected tickets of the Planning page, or archives or deletes them, through
 * the batches both pages share. Each ticket is written in page order, a ticket the server refuses stays selected, and
 * after a removal focus goes to the row below the last removed one in its group, else the row above the first, else
 * the group's chevron.
 *
 * @returns {{
 *   setField: (field: 'priority' | 'assignee', value: string) => Promise<void>,
 *   archive: () => Promise<void>,
 *   remove: () => Promise<void>,
 * }} The function that sets a field on every selected ticket ('' clears the assignee), and the functions that archive
 *   and delete the selection after asking.
 */
export const usePlanningBatchEdits = () => {
  const { selected } = usePlanningSelection();
  const { shownRowsFor } = usePlanningFilter();
  const { groupOf } = usePlanningGroups();
  const frame = usePlanningBatch();
  const { write, rowSelector, chevronSelector } = frame;

  return useBatchEdits({
    frame,
    selected,
    write,
    placeOf: (code) => {
      const group = groupOf(code);
      return { place: group, codes: shownRowsFor(group).map((t) => t.code) };
    },
    focusCode: (code) =>
      /** @type {HTMLElement | null} */ (document.querySelector(rowSelector(code)))?.focus({ preventScroll: true }),
    focusPlace: (group) =>
      /** @type {HTMLElement | null} */ (
        document.querySelector(chevronSelector(/** @type {{ code: string }} */ (group)))
      )?.focus({
        preventScroll: true,
      }),
  });
};
