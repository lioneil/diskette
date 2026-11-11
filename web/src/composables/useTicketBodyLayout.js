import { computed, toValue } from 'vue';

// From this drawer width the description wraps round the fields card, which floats on its right.
const WRAP_WIDTH = 680;
// From this drawer width a card across the top holds two label and value pairs per row.
const TWO_PAIR_WIDTH = 460;

/**
 * Decides where a ticket's fields are drawn for the drawer's width and the description's editing state.
 *
 * @param {object} options - What the layout reads.
 * @param {import('vue').MaybeRefOrGetter<number>} options.width - The drawer's width in pixels.
 * @param {import('vue').MaybeRefOrGetter<boolean>} options.phone - Whether the window is phone sized, which always
 *   gives one pair and the card across the top.
 * @param {import('vue').MaybeRefOrGetter<boolean>} [options.editing] - Whether the description's editor is open, which
 *   puts the card across the top with three pairs from the wrap width. A missing value counts as not editing.
 * @returns {{
 *   placement: import('vue').ComputedRef<'wrap' | 'top'>,
 *   columns: import('vue').ComputedRef<1 | 2 | 3>,
 * }} Whether the description wraps round the fields or the fields run across the top, and how many label and value pairs a
 *   row of them holds.
 */
export const useTicketBodyLayout = ({ width, phone, editing }) => {
  const placement = computed(() =>
    !toValue(phone) && toValue(width) >= WRAP_WIDTH && !toValue(editing) ? 'wrap' : 'top',
  );
  const columns = computed(() => {
    if (placement.value === 'wrap' || toValue(phone) || toValue(width) < TWO_PAIR_WIDTH) return 1;
    return toValue(width) < WRAP_WIDTH ? 2 : 3;
  });
  return { placement, columns };
};
