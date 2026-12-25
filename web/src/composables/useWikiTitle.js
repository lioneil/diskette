import { watch } from 'vue';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * Titles the tab on the wiki with the page on screen, a pipe and the project's name. An open ticket titles it instead, as
 * everywhere on the board.
 *
 * @param {import('vue').ComputedRef<{ title: string } | null>} page - The page on screen.
 */
export const useWikiTitle = (page) => {
  const { meta } = useMeta();
  const { code } = useTicketRoute();
  const { view } = useCurrentView();
  watch(
    [meta, code, view, () => page.value?.title],
    ([m, c, v, title]) => {
      if (c || !m || v !== 'wiki') return;
      // A home page is often titled after the project, which would name it twice.
      const shown = title && title !== m.name ? title : 'Wiki';
      document.title = `${shown} | ${m.name}`;
    },
    { immediate: true },
  );
};
