import { computed, toValue } from 'vue';

// From this drawer width the fields card is drawn beside the description.
const BESIDE_WIDTH = 680;
// From this drawer width a card above the description holds two label and value pairs per row.
const TWO_PAIR_WIDTH = 460;

/**
 * Decides where a ticket's fields are drawn for the drawer's width.
 *
 * @param {object} options - What the layout reads.
 * @param {import('vue').MaybeRefOrGetter<number>} options.width - The drawer's width in pixels.
 * @param {import('vue').MaybeRefOrGetter<boolean>} options.phone - Whether the window is phone sized, which always
 *   gives one pair and no side column.
 * @returns {{ beside: import('vue').ComputedRef<boolean>, columns: import('vue').ComputedRef<1 | 2> }} Whether the
 *   fields are drawn beside the description, and how many label and value pairs a row of them holds.
 */
export const useTicketBodyLayout = ({ width, phone }) => {
  const beside = computed(() => !toValue(phone) && toValue(width) >= BESIDE_WIDTH);
  const columns = computed(() => (beside.value || toValue(phone) || toValue(width) < TWO_PAIR_WIDTH ? 1 : 2));
  return { beside, columns };
};
