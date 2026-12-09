import { computed, nextTick } from 'vue';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningView } from '@/composables/usePlanningView.js';

/**
 * What the Planning selection bar shows and does beyond the selection and batch moves it reads: whether every shown
 * row is selected, the count line, the tooltip of the two edge buttons and the handler of a picked sprint.
 *
 * @returns {{
 *   allSelected: import('vue').ComputedRef<boolean>,
 *   countText: import('vue').ComputedRef<string>,
 *   topTitle: import('vue').ComputedRef<string>,
 *   bottomTitle: import('vue').ComputedRef<string>,
 *   onPickTarget: (key: string) => void,
 * }} Whether every selectable row is selected, the count line (how far a batch is while one runs), the tooltips of
 *   Move to the top and Move to the bottom (the reason while the rows are sorted), and the handler of a key of the
 *   Move to sprint menu.
 */
export const usePlanningSelectionBar = () => {
  const { count, text } = usePlanningSelection();
  const { moveTo, progress, isBusy } = usePlanningBatchMoves();
  const { groupsInOrder } = usePlanningGroups();
  const { shownCodes } = usePlanningRows();
  const { canReorder, sortName } = usePlanningView();

  const allSelected = computed(() => count.value === shownCodes('main').length);
  const countText = computed(() =>
    isBusy.value ? `Moving ${progress.value.done} of ${progress.value.total}` : text.value,
  );
  const sortedHint = computed(() => `Sorted by ${sortName.value}. Sort by planning order to reorder.`);
  const topTitle = computed(() => (canReorder.value ? 'Move to the top' : sortedHint.value));
  const bottomTitle = computed(() => (canReorder.value ? 'Move to the bottom' : sortedHint.value));

  // The menu closes and returns focus to its trigger right after the pick, so the move starts a tick later.
  const onPickTarget = (key) => {
    nextTick(() => {
      const group = groupsInOrder().find((g) => `to:${g.code}` === key);
      if (group) moveTo(group);
    });
  };

  return { allSelected, countText, topTitle, bottomTitle, onPickTarget };
};
