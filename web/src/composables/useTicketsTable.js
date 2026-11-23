import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * @typedef {{
 *   code: string,
 *   title: string,
 *   type: string,
 *   column: string,
 *   priority: string,
 *   assignee?: string,
 *   sprint?: string,
 *   points?: number,
 *   updated?: string,
 * }} TableTicket
 */

/**
 * Provides the Tickets table's row handlers: opening a pressed row's ticket in the drawer, and moving focus to a
 * ticket's row.
 *
 * @param {import('vue').Ref<{ focusRow: (value: unknown) => void } | null>} table - The data table the rows are in.
 * @returns {{
 *   openRow: (event: Event, row: { item: Record<string, unknown> }) => void,
 *   focusRow: (code: string) => void,
 *   ticket: (item: Record<string, unknown>) => TableTicket,
 * }} The function that opens the ticket of a pressed row, the function that focuses a ticket's row, and the function
 *   that reads a row's item as a ticket.
 */
export const useTicketsTable = (table) => {
  const { open } = useTicketRoute();
  const openRow = (event, { item }) => open(String(item.code));
  const focusRow = (code) => table.value?.focusRow(code);
  const ticket = (item) => /** @type {TableTicket} */ (item);
  return { openRow, focusRow, ticket };
};
