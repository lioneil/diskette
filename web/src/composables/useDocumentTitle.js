import { watch } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// The tab names the open ticket by its code, and the board otherwise.
export function useDocumentTitle() {
  const { meta } = useMeta();
  const { code } = useTicketRoute();
  watch(
    [meta, code],
    ([m, c]) => {
      if (c) document.title = c;
      else if (m) document.title = `${m.name} board`;
    },
    { immediate: true },
  );
}
