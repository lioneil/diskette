import { computed } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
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
 *   due?: string,
 *   resolved?: string,
 *   points?: number,
 *   updated?: string,
 * }} TableTicket
 */

// A stacked row ends with the assignee at its right end, so the due date moves from after the sprint to before it,
// where it follows the priority.
const dueFirst = (headers) => {
  const due = headers.find((h) => h.key === 'due');
  if (!due) return headers;
  const rest = headers.filter((h) => h !== due);
  rest.splice(
    rest.findIndex((h) => h.key === 'assignee'),
    0,
    due,
  );
  return rest;
};

/**
 * Provides the Tickets table's row handlers, which open a pressed row's ticket in the drawer and move focus to a
 * ticket's row, and its headers, which leave out the Sprint one while sprints are off and put Due before Assignee on
 * a phone.
 *
 * @template {{ key: string }} Header
 * @param {import('vue').Ref<{ focusRow: (value: unknown) => void } | null>} table - The data table the rows are in.
 * @param {Header[]} allHeaders - Every header the table has with sprints on.
 * @returns {{
 *   openRow: (event: Event, row: { item: Record<string, unknown> }) => void,
 *   focusRow: (code: string) => void,
 *   ticket: (item: Record<string, unknown>) => TableTicket,
 *   headers: import('vue').ComputedRef<Header[]>,
 * }} The function that opens the ticket of a pressed row, the function that focuses a ticket's row, the function
 *   that reads a row's item as a ticket, and the headers to draw.
 */
export const useTicketsTable = (table, allHeaders) => {
  const { isUsingSprints } = useSprintsSetting();
  const { open } = useTicketRoute();
  const openRow = (event, { item }) => open(String(item.code));
  const focusRow = (code) => table.value?.focusRow(code);
  const ticket = (item) => /** @type {TableTicket} */ (item);
  const isPhone = useMediaQuery('(max-width: 760px)');
  const headers = computed(() => {
    const shown = isUsingSprints.value ? allHeaders : allHeaders.filter((h) => h.key !== 'sprint');
    return isPhone.value ? dueFirst(shown) : shown;
  });
  return { openRow, focusRow, ticket, headers };
};
