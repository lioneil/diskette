import { nextTick, watch } from 'vue';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * Returns focus to the Tickets table when the drawer closes: to the row of the ticket that was open, or to the first
 * row when that ticket is no longer listed, as after it was deleted while open.
 *
 * @param {import('vue').Ref<{ focusRow: (code: string) => void } | null>} table - The Tickets table.
 */
export const useTicketsDrawerFocus = (table) => {
  const { code } = useTicketRoute();
  const { rows } = useTicketsView();
  watch(code, async (now, before) => {
    if (now || !before) return;
    await nextTick();
    const listed = rows.value.some((t) => t.code === before);
    const target = listed ? before : rows.value[0]?.code;
    if (target) table.value?.focusRow(target);
  });
};
