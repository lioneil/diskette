import { ref } from 'vue';

// Which done tickets the board's resolved lanes show while no sprint scopes the board: those resolved within the last
// DAYS days, or every one when the board shows all.

const DAY = 86400000;

/** The number of days the window reaches back. */
const DAYS = 14;

/** @type {import('vue').Ref<boolean>} */
const isShowingAll = ref(false);

/**
 * The start of the window: DAYS before now.
 *
 * @param {number} now - The current time in milliseconds.
 * @returns {number} The earliest resolved time the window shows, in milliseconds.
 */
const windowStart = (now) => now - DAYS * DAY;

/**
 * The time a ticket was resolved.
 *
 * @param {{ resolved?: string }} ticket - The ticket to read.
 * @returns {number} The resolved time in milliseconds, or NaN when the ticket has no readable one. A bare date counts
 *   from local midnight.
 */
const resolvedAt = (ticket) => {
  const value = ticket.resolved ?? '';
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])).getTime() : Date.parse(value);
};

/**
 * Whether a ticket was resolved at or after the start of the window.
 *
 * @param {{ resolved?: string }} ticket - The ticket to test.
 * @param {number} start - The start of the window in milliseconds.
 * @returns {boolean} False when the ticket has no readable resolved time.
 */
const isRecent = (ticket, start) => {
  const at = resolvedAt(ticket);
  return !Number.isNaN(at) && at >= start;
};

/**
 * The Done column's window and whether the board lifts it.
 *
 * @returns {{
 *   isShowingAll: import('vue').Ref<boolean>,
 *   DAYS: number,
 *   windowStart: (now: number) => number,
 *   resolvedAt: (ticket: { resolved?: string }) => number,
 *   isRecent: (ticket: { resolved?: string }, start: number) => boolean,
 * }} The show all flag, the day count, the two window calls, and the function that reads when a ticket was resolved.
 */
export const useDoneWindow = () => ({ isShowingAll, DAYS, windowStart, resolvedAt, isRecent });
