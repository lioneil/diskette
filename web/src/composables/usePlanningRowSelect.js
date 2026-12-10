import { computed, toValue } from 'vue';
import { useLongPress } from '@/composables/useLongPress.js';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * What a Planning row does with a click, a modifier click and a long press: a plain click opens the ticket, Ctrl or
 * Meta click toggles the row, Shift click extends the selection to it, and a long press on a touch screen toggles it. A
 * click on the row's checkbox toggles the row, and a Shift click on it extends the selection to it.
 * A row the viewer cannot select, such as one in a closed sprint, opens the ticket for every click.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} code - The row's ticket code.
 * @param {import('vue').MaybeRefOrGetter<boolean>} isSelectable - Whether the row can join the selection.
 * @returns {{
 *   isSelected: import('vue').ComputedRef<boolean>,
 *   isSelecting: import('vue').ComputedRef<boolean>,
 *   count: import('vue').ComputedRef<number>,
 *   hasOthers: import('vue').ComputedRef<boolean>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 *   onClick: (e: MouseEvent) => void,
 *   onMousedown: (e: MouseEvent) => void,
 *   onCheckboxClick: (e: MouseEvent) => void,
 *   pressAttrs: import('vue').ComputedRef<Record<string, (e: Event) => void>>,
 * }} Whether the row is selected, whether any row is, how many rows are selected, whether the row is selected with others, whether a batch is moving the selection (the checkbox is disabled
 *   meanwhile), the row's click and mousedown handlers, the checkbox's click handler, and the long press handlers to
 *   bind on the row when it is selectable.
 */
export const usePlanningRowSelect = (code, isSelectable) => {
  const { isSelected, count, toggle, extendTo } = usePlanningSelection();
  const { open } = useTicketRoute();
  const { isBusy } = usePlanningBatchMoves();
  const longPress = useLongPress(() => {
    if (!isBusy.value) toggle(toValue(code));
  });

  // The selection stays as it is while a batch moves it.
  const onClick = (e) => {
    const target = toValue(code);
    if (!toValue(isSelectable)) return open(target);
    if (!e.shiftKey && !e.ctrlKey && !e.metaKey) return open(target);
    if (isBusy.value) return;
    return e.shiftKey ? extendTo(target) : toggle(target);
  };

  // A Shift press would start a text range across the rows it extends over.
  const onMousedown = (e) => {
    if (e.shiftKey && toValue(isSelectable)) e.preventDefault();
  };

  // The box toggles its row, and a Shift click extends the selection to it. The box is set to the row's state afterward,
  // since a Shift click on a selected row leaves it selected and the browser has already unchecked the box.
  const onCheckboxClick = (e) => {
    const target = toValue(code);
    if (e.shiftKey) extendTo(target);
    else toggle(target);
    e.target.checked = isSelected(target);
  };

  return {
    isSelected: computed(() => isSelected(toValue(code))),
    isSelecting: computed(() => count.value > 0),
    count,
    hasOthers: computed(() => isSelected(toValue(code)) && count.value > 1),
    isBusy,
    onClick,
    onMousedown,
    onCheckboxClick,
    pressAttrs: computed(() => (toValue(isSelectable) ? longPress : {})),
  };
};
