import { computed, ref } from 'vue';

// The cards going with the one being dragged, shared by every lane of the board; null when no card is dragged.
/** @type {import('vue').Ref<string[] | null>} */
const carried = ref(null);
const isDragging = computed(() => carried.value !== null);

/**
 * The state of a card, or a selection of them, being dragged on the board, which each card reads to know whether to
 * fade and the board reads to stop snapping to its lanes.
 *
 * @returns {{
 *   isDragging: import('vue').ComputedRef<boolean>,
 *   begin: (codes: string[]) => void,
 *   end: () => void,
 *   isFaded: (code: string) => boolean,
 * }} Whether a card is being dragged, the function that starts a drag with the codes of the other selected cards it
 *   takes along (none for one card), the one that ends it, and whether the card of a code is faded because it goes with
 *   the drag.
 */
export const useBoardDrag = () => {
  const begin = (codes) => {
    carried.value = codes;
  };

  const end = () => {
    carried.value = null;
  };

  const isFaded = (code) => carried.value?.includes(code) === true;

  return { isDragging, begin, end, isFaded };
};
