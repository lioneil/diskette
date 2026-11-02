import { nextTick, watch } from 'vue';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const KEYS = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End']);

/**
 * The keyboard handling of the Planning rows: arrow keys, Home and End between rows, the remembered Tab stop, and
 * focus back on a row when the ticket drawer opened from it closes. Enter and Space open the ticket through the
 * row's own click. The page binds the two handlers on its root.
 * @returns {{ onKeydown: (e: KeyboardEvent) => void, onFocusin: (e: FocusEvent) => void }} The root's key and focus
 *   handlers.
 */
export function usePlanningNavigation() {
  const { stepFrom, remember } = usePlanningRows();
  const { code } = useTicketRoute();

  const rowOf = (el) => el?.closest?.('[data-row]');
  const focusRow = (ticket) => document.querySelector(`[data-row="${ticket}"]`)?.focus();

  function onKeydown(e) {
    const row = rowOf(e.target);
    if (!row || !KEYS.has(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    const to = stepFrom(row.dataset.list, row.dataset.row, e.key);
    if (to) focusRow(to);
  }

  function onFocusin(e) {
    const row = rowOf(e.target);
    if (row) remember(row.dataset.list, row.dataset.row);
  }

  watch(code, (now, was) => {
    if (was && !now) nextTick(() => focusRow(was));
  });

  return { onKeydown, onFocusin };
}
