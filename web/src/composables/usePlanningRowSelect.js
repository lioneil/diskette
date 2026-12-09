import { computed, toValue } from 'vue';
import { useLongPress } from '@/composables/useLongPress.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * What a Planning row does with a click, a modifier click and a long press: a plain click opens the ticket, Ctrl or
 * Meta click toggles the row, Shift click extends the selection to it, and a long press on a touch screen toggles it.
 * A row the viewer cannot select, such as one in a closed sprint, opens the ticket for every click.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} code - The row's ticket code.
 * @param {import('vue').MaybeRefOrGetter<boolean>} isSelectable - Whether the row can join the selection.
 * @returns {{
 *   isSelected: import('vue').ComputedRef<boolean>,
 *   isSelecting: import('vue').ComputedRef<boolean>,
 *   onClick: (e: MouseEvent) => void,
 *   onMousedown: (e: MouseEvent) => void,
 *   onChange: () => void,
 *   pressAttrs: import('vue').ComputedRef<Record<string, (e: Event) => void>>,
 * }} Whether the row is selected, whether any row is, the row's click and mousedown handlers, the checkbox's change
 *   handler, and the long press handlers to bind on the row when it is selectable.
 */
export const usePlanningRowSelect = (code, isSelectable) => {
  const { isSelected, count, toggle, extendTo } = usePlanningSelection();
  const { open } = useTicketRoute();
  const longPress = useLongPress(() => toggle(toValue(code)));

  const onClick = (e) => {
    const target = toValue(code);
    if (!toValue(isSelectable)) return open(target);
    if (e.shiftKey) return extendTo(target);
    if (e.ctrlKey || e.metaKey) return toggle(target);
    return open(target);
  };

  // A Shift press would start a text range across the rows it extends over.
  const onMousedown = (e) => {
    if (e.shiftKey && toValue(isSelectable)) e.preventDefault();
  };

  const onChange = () => toggle(toValue(code));

  return {
    isSelected: computed(() => isSelected(toValue(code))),
    isSelecting: computed(() => count.value > 0),
    onClick,
    onMousedown,
    onChange,
    pressAttrs: computed(() => (toValue(isSelectable) ? longPress : {})),
  };
};
