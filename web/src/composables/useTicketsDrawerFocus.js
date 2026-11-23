import { nextTick, watch } from 'vue';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * Returns focus to the Tickets table when the drawer closes: to the row of the ticket that was open, or to the first
 * row in the table's order when that ticket is no longer listed, as after it was deleted while open.
 *
 * @param {import('vue').Ref<{ focusRow: (code: string) => void } | null>} table - The Tickets table.
 */
export const useTicketsDrawerFocus = (table) => {
  const { code } = useTicketRoute();
  watch(code, async (now, before) => {
    if (now || !before) return;
    await nextTick();
    table.value?.focusRow(before);
  });
};
