import { watch } from 'vue';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// The tab names the open ticket by its code, and the page otherwise: the board or the Planning page.
export const useDocumentTitle = () => {
  const { meta } = useMeta();
  const { code } = useTicketRoute();
  const { view } = useCurrentView();
  watch(
    [meta, code, view],
    ([m, c, v]) => {
      if (c) document.title = c;
      else if (m) document.title = `${m.name} ${v}`;
    },
    { immediate: true },
  );
};
