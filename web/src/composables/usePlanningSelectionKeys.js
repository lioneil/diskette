import { onMounted, onScopeDispose } from 'vue';
import { useEpicsSheetState } from '@/composables/useEpicsSheetState.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';

/**
 * The keys of the Planning selection. On a focused row, X toggles it, Shift with Up or Down extends the selection one
 * row and moves focus there, and Mod+A selects the rows of its group. Escape clears the selection from a listener on
 * the window in the capture phase, so it runs before the drawer, the filter field and the page's other Escape
 * handlers; it leaves the key alone while a dialog, the Epics sheet or a menu is open, so Escape closes that first. The
 * page binds `onKeydown` on its rows' container, and the Escape listener is added while the page is mounted. The
 * selection is cleared when the page unmounts.
 *
 * @returns {{ onKeydown: (e: KeyboardEvent) => void }} The root's key handler.
 */
export const usePlanningSelectionKeys = () => {
  const { findRow } = useShortcutTable();
  const { stepFrom } = usePlanningRows();
  const { groupOf } = usePlanningGroups();
  const { canSelect, count, isSelected, toggle, extendTo, selectGroup, clear } = usePlanningSelection();
  const { isAnyOpen } = useOverlay();
  const { sheetOpen } = useEpicsSheetState();
  const { isBusy } = usePlanningBatchMoves();

  const onKeydown = (e) => {
    if (isBusy.value) return;
    const row = /** @type {HTMLElement | null} */ (
      e.target.closest?.('[data-planning-row]')?.querySelector('[data-row]') ?? null
    );
    if (!row || row.dataset.list !== 'main' || e.altKey || !canSelect.value) return;
    const hit = findRow('planning-selection', e);
    if (!hit) return;
    const code = row.dataset.row;
    e.preventDefault();
    if (hit.action === 'toggle') return toggle(code);
    if (hit.action === 'group') return selectGroup(groupOf(code));
    const next = stepFrom('main', code, e.key);
    if (!next || next === code) return;
    if (!isSelected(code)) toggle(code);
    extendTo(next);
    /** @type {HTMLElement | null} */ (document.querySelector(`[data-row="${next}"]`))?.focus();
  };

  // A menu, a dialog or the Epics sheet is closed by this Escape before the selection is.
  const onEscape = (e) => {
    if (e.key !== 'Escape' || e.isComposing || count.value === 0 || isBusy.value) return;
    if (isAnyOpen.value || sheetOpen.value || document.querySelector('[data-popover]')) return;
    e.preventDefault();
    e.stopPropagation();
    clear();
  };
  onMounted(() => window.addEventListener('keydown', onEscape, true));
  onScopeDispose(() => window.removeEventListener('keydown', onEscape, true));
  // Leaving the page drops its selection.
  onScopeDispose(clear);

  return { onKeydown };
};
