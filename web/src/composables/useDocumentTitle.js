import { watch } from 'vue';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const PAGES = { planning: 'Planning', tickets: 'Tickets' };

/**
 * Titles the tab with what is shown, a pipe and the project's name: the open ticket's code, or the page. The board is
 * the project's name alone. The wiki titles its own pages, from its lazy chunk. The title in index.html stays until the
 * project's name loads.
 */
export const useDocumentTitle = () => {
  const { meta } = useMeta();
  const { code } = useTicketRoute();
  const { view } = useCurrentView();
  watch(
    [meta, code, view],
    ([m, c, v]) => {
      if (!m || (v === 'wiki' && !c)) return;
      const shown = c || PAGES[v];
      document.title = shown ? `${shown} | ${m.name}` : m.name;
    },
    { immediate: true },
  );
};
