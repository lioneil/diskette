import { computed, ref } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useFormat } from '@/composables/useFormat.js';

const MOVES = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End']);

// The element a move key reaches among a list of elements, stopping at the ends.
const stepIn = (list, el, key) => {
  const at = list.indexOf(el);
  if (key === 'ArrowDown') return list[Math.min(at + 1, list.length - 1)];
  if (key === 'ArrowUp') return list[Math.max(at - 1, 0)];
  if (key === 'Home') return list[0];
  return list.at(-1);
};

/**
 * The rows, the progress line and the keys of an epic drawer's Tickets section. The rows are the epic's tickets with the
 * open ones first and the done ones after, each group in the board's order. On a row's button, Up, Down, Home and End
 * move among the rows and stop at the ends; every other key, Enter and Space included, is left to the button, and so
 * are keys held with Ctrl, Meta, Alt or Shift. One row takes Tab: the last one focused while it is listed, otherwise
 * the first. The section binds the two handlers on its list element.
 *
 * @param {() => string} code - Reads the code of the epic the section shows, so the rows follow a change of epic.
 * @returns {{
 *   rows: import('vue').ComputedRef<object[]>,
 *   total: import('vue').ComputedRef<number>,
 *   line: import('vue').ComputedRef<string>,
 *   percent: import('vue').ComputedRef<number>,
 *   isDone: (ticket: object) => boolean,
 *   isTabbable: (code: string) => boolean,
 *   onFocusin: (e: FocusEvent) => void,
 *   onKeydown: (e: KeyboardEvent) => void,
 * }} The epic's tickets in display order, how many there are, the progress line ("2 of 5 tickets done, 8 of 17 points"),
 *   the share done as a whole percent, whether a ticket is in a resolved column, whether a ticket's row takes Tab, and
 *   the focus and key handlers of the list element.
 */
export const useEpicTickets = (code) => {
  const { isResolved } = useBoard();
  const { progressOf } = useEpicProgress();
  const { count } = useFormat();

  // The row last focused. It takes the Tab stop while it is listed; otherwise the first row does.
  const current = ref('');

  const progress = computed(() => progressOf(code()));

  const rows = computed(() => {
    const { tickets } = progress.value;
    return [...tickets.filter((t) => !isResolved(t.column)), ...tickets.filter((t) => isResolved(t.column))];
  });

  const total = computed(() => progress.value.total);
  const percent = computed(() => progress.value.percent);

  const line = computed(() => {
    const { done, donePoints, totalPoints } = progress.value;
    return `${done} of ${count(total.value, 'ticket')} done, ${donePoints} of ${count(totalPoints, 'point')}`;
  });

  const isDone = (ticket) => isResolved(ticket.column);

  const isTabbable = (ticketCode) => {
    const codes = rows.value.map((t) => t.code);
    return (codes.includes(current.value) ? current.value : codes[0]) === ticketCode;
  };

  const onFocusin = (e) => {
    const focused = e.target.closest?.('[data-epic-ticket]')?.dataset.epicTicket;
    if (focused) current.value = focused;
  };

  const onKeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !MOVES.has(e.key)) return;
    const el = e.target;
    if (!el.matches?.('[data-epic-ticket]')) return;
    e.preventDefault();
    const list = [...(el.closest('[data-epic-ticket-list]')?.querySelectorAll('[data-epic-ticket]') ?? [])];
    /** @type {HTMLElement | undefined} */ (stepIn(list, el, e.key))?.focus();
  };

  return { rows, total, line, percent, isDone, isTabbable, onFocusin, onKeydown };
};
