import { computed, toValue } from 'vue';

// From this drawer width the fields leave the top for a side pane.
const PANE_WIDTH = 680;
// From this drawer width a card across the top holds two label and value pairs per row.
const TWO_PAIR_WIDTH = 460;

/**
 * Decides where a ticket's fields are drawn for the drawer's width.
 *
 * @param {object} options - What the layout reads.
 * @param {import('vue').MaybeRefOrGetter<number>} options.width - The drawer's width in pixels.
 * @param {import('vue').MaybeRefOrGetter<boolean>} options.phone - Whether the window is phone sized, which always
 *   gives one pair and the card across the top.
 * @returns {{
 *   placement: import('vue').ComputedRef<'top' | 'pane'>,
 *   columns: import('vue').ComputedRef<1 | 2>,
 * }} Whether the fields run across the top or are in the side pane, and how many label and value pairs a row of them
 *   holds.
 */
export const useTicketBodyLayout = ({ width, phone }) => {
  const placement = computed(() => (!toValue(phone) && toValue(width) >= PANE_WIDTH ? 'pane' : 'top'));
  const columns = computed(() =>
    placement.value === 'top' && !toValue(phone) && toValue(width) >= TWO_PAIR_WIDTH ? 2 : 1,
  );
  return { placement, columns };
};
