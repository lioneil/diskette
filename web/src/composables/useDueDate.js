import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useToday } from '@/composables/useToday.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** @typedef {{ due?: string, column: string, resolved?: string }} DueTicket */

// Whether a value names a real day. A day that does not exist, such as February 30, comes back as another one.
const isDay = (/** @type {string | undefined} */ value) => {
  if (!DAY.test(value ?? '')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

// The day after a calendar day, counted in UTC, where every day has 24 hours.
const nextDay = (/** @type {string} */ day) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

/**
 * Provides the one rule for a ticket's due date: when it is late, and the words and color that say so. A ticket is done
 * once it has a resolved time or is in a resolved column, and a done ticket is neither late nor due soon.
 *
 * @returns {{
 *   isDay: (value: string | undefined) => boolean,
 *   isOverdue: (ticket: DueTicket) => boolean,
 *   dueOf: (ticket: DueTicket) => { text: string, title: string, spoken: string, color: 'error' | 'warning' | 'default' } | null,
 * }} The test that a value names a real day, the test that a ticket is late, and what to say about a ticket's due date:
 *   the words shown, the full date for a tooltip, the words a screen reader hears and the color, or null when the ticket
 *   has no due date. A value that is not a day is given as it was typed, without a color.
 */
export const useDueDate = () => {
  const { isResolved } = useBoard();
  const { formatDay, formatShortDay } = useFormat();
  const { today } = useToday();

  const isDone = (/** @type {DueTicket} */ ticket) => Boolean(ticket.resolved) || isResolved(ticket.column);

  const isOverdue = (/** @type {DueTicket} */ ticket) =>
    isDay(ticket.due) && ticket.due < today.value && !isDone(ticket);

  const dueOf = (/** @type {DueTicket} */ ticket) => {
    const { due } = ticket;
    if (!due) return null;
    if (!isDay(due)) return { text: due, title: `Due ${due}`, spoken: `Due ${due}`, color: 'default' };
    const title = `Due ${formatDay(due)}`;
    const say = (text, color) => ({ text, title, spoken: text, color });
    if (isOverdue(ticket)) return say(`Overdue, ${formatShortDay(due)}`, 'error');
    if (!isDone(ticket) && due === today.value) return say('Due today', 'warning');
    if (!isDone(ticket) && due === nextDay(today.value)) return say('Due tomorrow', 'warning');
    const text = formatShortDay(due);
    return { text, title, spoken: `Due ${text}`, color: 'default' };
  };

  return { isDay, isOverdue, dueOf };
};
