import { nextTick, watch } from 'vue';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const KEYS = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End']);

/**
 * The keyboard handling of the Planning rows: arrow keys, Home and End between rows, the remembered Tab stop, and
 * focus back on a row when the ticket drawer opened from it closes. A row's actions button belongs to the row for
 * the Tab stop and takes no arrow keys. Enter and Space open the ticket through the
 * row's own click. The page binds the two handlers on its root.
 *
 * @returns {{ onKeydown: (e: KeyboardEvent) => void, onFocusin: (e: FocusEvent) => void }} The root's key and focus
 *   handlers.
 */
export const usePlanningNavigation = () => {
  const { stepFrom, remember } = usePlanningRows();
  const { code } = useTicketRoute();

  // The row button of the row an element is in, which may be the row's actions button beside it.
  const rowOf = (el) => el?.closest?.('[data-row]') ?? el?.closest?.('.dk-planning-row')?.querySelector('[data-row]');
  const focusRow = (ticket) =>
    /** @type {HTMLElement | null} */ (document.querySelector(`[data-row="${ticket}"]`))?.focus();

  const onKeydown = (e) => {
    const row = rowOf(e.target);
    if (
      !row ||
      e.target.closest('.dk-planning-row-actions') ||
      !KEYS.has(e.key) ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.shiftKey
    ) {
      return;
    }
    e.preventDefault();
    const to = stepFrom(row.dataset.list, row.dataset.row, e.key);
    if (to) focusRow(to);
  };

  const onFocusin = (e) => {
    const row = rowOf(e.target);
    if (row) remember(row.dataset.list, row.dataset.row);
  };

  watch(code, (now, was) => {
    if (was && !now) nextTick(() => focusRow(was));
  });

  return { onKeydown, onFocusin };
};
