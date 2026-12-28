import { onMounted, onScopeDispose } from 'vue';
import { useBatch } from '@/composables/useBatch.js';
import { useBoardDrag } from '@/composables/useBoardDrag.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';

/**
 * The keys of the board's selection. On a focused card, X toggles it, Shift with Up or Down extends the selection one
 * card within its lane and moves focus there, and Mod+A selects the cards of its lane. Escape clears the selection from
 * a listener on the window in the capture phase, so it runs before the drawer, the filter field and the board's other
 * Escape handlers; it leaves the key alone while a dialog, a menu or a popover is open, so Escape closes that first,
 * and in the ticket drawer and in a text field other than the filter field, which use the key themselves. The board
 * binds `onKeydown` on its lanes' container, and the Escape listener is added while the board is mounted. Escape also
 * leaves the selection alone while a card is dragged, since the drop moves what was lifted, and when it repeats from a
 * key held down, such as one held through a drop.
 *
 * @returns {{ onKeydown: (e: KeyboardEvent) => void }} The lanes' key handler.
 */
export const useBoardSelectionKeys = () => {
  const { findRow, isTyping } = useShortcutTable();
  const { canSelect, count, isSelected, toggle, extendTo, selectLane, clear } = useBoardSelection();
  const { isAnyOpen } = useOverlay();
  const { isBusy } = useBatch();
  const { isDragging } = useBoardDrag();

  const onKeydown = (e) => {
    if (isBusy.value || !canSelect.value || e.altKey) return;
    const card = /** @type {HTMLElement | null} */ (e.target.closest?.('[data-card]'));
    const lane = card?.closest('[data-column]');
    if (!card || !lane) return;
    const hit = findRow('selection', e);
    if (!hit) return;
    const code = card.dataset.card;
    e.preventDefault();
    if (hit.action === 'toggle') return toggle(code);
    if (hit.action === 'group') return selectLane(/** @type {HTMLElement} */ (lane).dataset.column);
    const cards = [...lane.querySelectorAll('[data-card]')];
    const next = cards[cards.indexOf(card) + (e.key === 'ArrowUp' ? -1 : 1)];
    if (!next) return;
    if (!isSelected(code)) toggle(code);
    extendTo(/** @type {HTMLElement} */ (next).dataset.card);
    /** @type {HTMLElement} */ (next).focus();
  };

  // Whether Escape belongs to the field it was pressed in: the ticket drawer's fields and editors, and any text field
  // other than the board's own filter field, whose Escape clears the selection first.
  const isFieldKey = (target) => {
    if (target?.closest?.('[data-drawer]')) return true;
    return isTyping(target) && !target.closest('[data-board-search]');
  };

  // A menu, a dialog or a popover is closed by this Escape before the selection is, and a field keeps its own.
  const onEscape = (e) => {
    if (e.key !== 'Escape' || e.repeat || e.isComposing || count.value === 0) return;
    // This listener was added before a drag adds its own, so it still hears the key during one.
    if (isBusy.value || isDragging.value) return;
    if (isAnyOpen.value || document.querySelector('[data-popover]') || isFieldKey(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    clear();
  };
  onMounted(() => window.addEventListener('keydown', onEscape, true));
  onScopeDispose(() => window.removeEventListener('keydown', onEscape, true));

  return { onKeydown };
};
