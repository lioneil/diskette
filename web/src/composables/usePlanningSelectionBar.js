import { computed, nextTick } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningTargets } from '@/composables/usePlanningTargets.js';
import { usePlanningView } from '@/composables/usePlanningView.js';

/**
 * What the Planning selection bar shows and does: whether the viewer can write, the count and whether a batch runs,
 * whether every shown row is selected, the count line, the tooltip of the two edge buttons, the items of the Move to
 * sprint menu with the handler of a picked one, and the actions of the buttons.
 *
 * @returns {{
 *   canWrite: import('vue').ComputedRef<boolean>,
 *   count: import('vue').ComputedRef<number>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 *   canReorder: import('vue').ComputedRef<boolean>,
 *   allSelected: import('vue').ComputedRef<boolean>,
 *   countText: import('vue').ComputedRef<string>,
 *   topTitle: import('vue').ComputedRef<string>,
 *   bottomTitle: import('vue').ComputedRef<string>,
 *   targets: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   onPickTarget: (key: string) => void,
 *   selectAll: () => void,
 *   clear: () => void,
 *   toEdge: (edge: 'top' | 'bottom') => Promise<void>,
 * }} Whether the viewer can write, how many rows are selected, whether a batch is running, whether the rows may be
 *   reordered, whether every selectable row is selected, the count line (how far a batch is while one runs), the
 *   tooltips of Move to the top and Move to the bottom (the reason while the rows are sorted), the items of the Move to
 *   sprint menu, the handler of a key of that menu, and the functions that select all rows, clear the selection and move
 *   the selection to an edge of its groups.
 */
export const usePlanningSelectionBar = () => {
  const { canWrite } = useMeta();
  const { count, text, selectAll, clear } = usePlanningSelection();
  const { moveTo, toEdge, progress, isBusy } = usePlanningBatchMoves();
  const { targets, groupFor } = usePlanningTargets();
  const { shownCodes } = usePlanningRows();
  const { canReorder, sortedHint } = usePlanningView();

  const allSelected = computed(() => count.value === shownCodes('main').length);
  const countText = computed(() =>
    isBusy.value ? `Moving ${progress.value.done} of ${progress.value.total}` : text.value,
  );
  const topTitle = computed(() => (canReorder.value ? 'Move to the top' : sortedHint.value));
  const bottomTitle = computed(() => (canReorder.value ? 'Move to the bottom' : sortedHint.value));

  // The menu closes and returns focus to its trigger right after the pick, so the move starts a tick later.
  const onPickTarget = (key) => {
    nextTick(() => {
      const group = groupFor(key);
      if (group) moveTo(group);
    });
  };

  return {
    canWrite,
    count,
    isBusy,
    canReorder,
    allSelected,
    countText,
    topTitle,
    bottomTitle,
    targets,
    onPickTarget,
    selectAll,
    clear,
    toEdge,
  };
};
