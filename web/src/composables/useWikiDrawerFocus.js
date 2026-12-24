import { nextTick, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * Returns focus to the wiki page when the drawer closes: to the page's link to the ticket that was open, or to its
 * heading when it has none. A drawer that closes because another page opens leaves the focus to that page.
 *
 * @param {import('vue').Ref<{ focusTicketLink: (code: string) => void } | null>} page - The wiki page.
 */
export const useWikiDrawerFocus = (page) => {
  const { code } = useTicketRoute();
  const route = useRoute();
  watch([code, () => route.path], async ([now, path], [before, was]) => {
    if (now || !before || path !== was) return;
    await nextTick();
    page.value?.focusTicketLink(before);
  });
};
