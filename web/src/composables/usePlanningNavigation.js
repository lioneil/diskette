import { nextTick, watch } from 'vue';
import { usePlanningEpicsNavigation } from '@/composables/usePlanningEpicsNavigation.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const KEYS = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End']);

/**
 * The keyboard handling of the Planning rows: arrow keys, Home and End between rows, the remembered Tab stop, and
 * focus back when the ticket drawer closes: on the Epics button when the drawer was opened from a sheet's ticket line,
 * on the card's line of the ticket when it was opened from the card, and otherwise on the row of the ticket the drawer
 * shows, or when that ticket has no row, the row of the ticket it opened on, or when neither has a row, the row that
 * takes Tab. A row's actions
 * button belongs to the row for the Tab stop and takes no arrow keys. Enter and Space open the ticket through the
 * row's own click. The page binds the two handlers on its root.
 *
 * @returns {{ onKeydown: (e: KeyboardEvent) => void, onFocusin: (e: FocusEvent) => void }} The root's key and focus
 *   handlers.
 */
export const usePlanningNavigation = () => {
  const { stepFrom, remember } = usePlanningRows();
  const { code } = useTicketRoute();
  const { takeOpener } = usePlanningEpicsNavigation();

  // The row button of the row an element is in, which may be the row's actions button beside it.
  const rowOf = (el) =>
    el?.closest?.('[data-row]') ?? el?.closest?.('[data-planning-row]')?.querySelector('[data-row]');
  const focusRow = (ticket) => {
    const row = /** @type {HTMLElement | null} */ (document.querySelector(`[data-row="${ticket}"]`));
    row?.focus();
    return Boolean(row);
  };

  const onKeydown = (e) => {
    const row = rowOf(e.target);
    if (
      !row ||
      e.target.closest('[data-actions]') ||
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

  const focusEpicsButton = () => {
    const button = /** @type {HTMLElement | null} */ (document.querySelector('[data-epics-button]'));
    button?.focus();
    return Boolean(button) && document.activeElement === button;
  };
  // The card's line of a ticket, skipping the card that is hidden because the page is narrow.
  const focusLine = (ticket) => {
    const lines = [...document.querySelectorAll(`[data-epic-ticket="${ticket}"]`)];
    const line = /** @type {HTMLElement | undefined} */ (
      lines.find((el) => /** @type {HTMLElement} */ (el).offsetParent !== null)
    );
    line?.focus();
    return Boolean(line);
  };

  // The ticket the drawer opened on: its row takes focus when the drawer closes on a ticket that has no row.
  let opened = code.value;

  watch(code, (now, was) => {
    if (now && !was) opened = now;
    if (was && !now) {
      const from = takeOpener(was);
      nextTick(
        () =>
          (from === 'sheet' && focusEpicsButton()) ||
          (from === 'card' && focusLine(was)) ||
          focusRow(was) ||
          focusRow(opened) ||
          /** @type {HTMLElement | null} */ (document.querySelector('[data-row][tabindex="0"]'))?.focus(),
      );
    }
  });

  return { onKeydown, onFocusin };
};
