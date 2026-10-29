import { watch } from 'vue';
import { useCloseTicket } from '@/composables/useCloseTicket.js';
import { useRecent } from '@/composables/useRecent.js';

// The route names the open ticket; opening one adds it to the recently opened list.
export function useOpenTicket() {
  const { code, close } = useCloseTicket();
  const { remember } = useRecent();
  watch(
    code,
    (c) => {
      if (c) remember(c);
    },
    { immediate: true },
  );
  return { code, close };
}
