import { useBatchItems } from '@/composables/useBatchItems.js';
import { usePlanningBatch } from '@/composables/usePlanningBatch.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';

/**
 * The items of the Priority and Assignee submenus of the Planning selection, shown by the selection bar and by the row
 * menu of a selected row. Each is a list of radio rows keyed `priority:` or `assignee:`, with the row checked that
 * every selected ticket shares, and none checked when they differ.
 *
 * @returns {{
 *   priorityItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   assigneeItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 * }} The functions that list the items of the Priority and the Assignee menus for the selection.
 */
export const usePlanningBatchItems = () => {
  const { selected } = usePlanningSelection();
  const { cardOf } = usePlanningBatch();
  return useBatchItems(selected, cardOf);
};
