import { watch } from 'vue';
import { useRecent } from '@/composables/useRecent.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * Adds the ticket that opens to the recently opened list, once per open.
 */
export const useRecentRecorder = () => {
  const { code } = useTicketRoute();
  const { remember } = useRecent();
  watch(
    code,
    (c) => {
      if (c) remember(c);
    },
    { immediate: true },
  );
};
