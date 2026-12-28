import { computed, toValue } from 'vue';
import { useBatch } from '@/composables/useBatch.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useLongPress } from '@/composables/useLongPress.js';

// The widths at which a tap on a card changes the selection while one is in progress.
const PHONE = '(max-width: 760px)';

/**
 * What a card does with a click for the board's selection: a Ctrl or Command click toggles the card, a Shift click
 * extends the selection to it, and at a phone width a tap toggles it while any card is selected. A viewer who cannot
 * write keeps every click as the browser's own link click. A click while a batch runs changes nothing. A click that a key
 * made, such as Enter on a focused card, is no tap and opens the ticket at every width. The long press stays in force
 * for everyone.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} code - The code of the ticket the card shows.
 * @param {(point: { x: number, y: number }) => void} onPress - What a long press does, called with the point it
 *   started at.
 * @returns {{
 *   isSelected: import('vue').ComputedRef<boolean>,
 *   count: import('vue').ComputedRef<number>,
 *   hasOthers: import('vue').ComputedRef<boolean>,
 *   onMousedown: (e: MouseEvent) => void,
 *   pressAttrs: Record<string, (e: Event) => void>,
 * }} Whether the card is selected, how many cards are selected, whether the card is selected with others, the
 *   mousedown handler that keeps a Shift press from starting a text range, and the long press handlers with the click
 *   handler that applies the selection rules.
 */
export const useCardSelect = (code, onPress) => {
  const { isSelected: isCodeSelected, count, canSelect, toggle, extendTo } = useBoardSelection();
  const { isBusy } = useBatch();
  const longPress = useLongPress(onPress);

  // Runs in the capture phase, before the router link's own click handler, so a click it takes cannot navigate.
  // The long press goes first so a click that ends a press is swallowed before the selection sees it.
  const onClickCapture = (e) => {
    longPress.onClickCapture(e);
    if (e.defaultPrevented || !canSelect.value) return;
    const isModified = e.ctrlKey || e.metaKey || e.shiftKey;
    // A click a pointer made has a detail of 1 or more; Enter on a focused link makes one with none.
    const isTap = !isModified && e.detail > 0 && count.value > 0 && window.matchMedia(PHONE).matches;
    if (!isModified && !isTap) return;
    e.preventDefault();
    if (isBusy.value) return;
    if (e.shiftKey) extendTo(toValue(code));
    else toggle(toValue(code));
  };

  const onMousedown = (e) => {
    if (e.shiftKey && canSelect.value) e.preventDefault();
  };

  return {
    isSelected: computed(() => isCodeSelected(toValue(code))),
    count,
    hasOthers: computed(() => isCodeSelected(toValue(code)) && count.value > 1),
    onMousedown,
    pressAttrs: { ...longPress, onClickCapture },
  };
};
