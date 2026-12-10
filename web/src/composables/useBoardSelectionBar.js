import { computed, nextTick } from 'vue';
import { useBoardBatchMoves } from '@/composables/useBoardBatchMoves.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardTargets } from '@/composables/useBoardTargets.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * What the board selection bar shows and does: whether the viewer can write, the count and whether a batch runs, the
 * count line, the items of the Move to menu with the handler of a picked one, and the action of Clear selection.
 *
 * @returns {{
 *   canWrite: import('vue').ComputedRef<boolean>,
 *   count: import('vue').ComputedRef<number>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 *   countText: import('vue').ComputedRef<string>,
 *   targets: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   onPickTarget: (key: string) => void,
 *   clear: () => void,
 * }} Whether the viewer can write, how many cards are selected, whether a batch is running, the count line (how far a
 *   batch is while one runs), the items of the Move to menu, the handler of a key of that menu, and the function that
 *   clears the selection.
 */
export const useBoardSelectionBar = () => {
  const { canWrite } = useMeta();
  const { count, text, clear } = useBoardSelection();
  const { moveTo, progress, isBusy } = useBoardBatchMoves();
  const { targets, columnFor } = useBoardTargets();

  const countText = computed(() =>
    isBusy.value ? `${progress.value.verb} ${progress.value.done} of ${progress.value.total}` : text.value,
  );

  // The menu closes and returns focus to its trigger right after the pick, so the move starts a tick later.
  const onPickTarget = (key) => {
    nextTick(() => {
      const column = columnFor(key);
      if (column) moveTo(column);
    });
  };

  return { canWrite, count, isBusy, countText, targets, onPickTarget, clear };
};
