import { onScopeDispose, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

// How long a change pauses before the count or the sort is announced.
const ANNOUNCE_DELAY = 500;

/**
 * Tells a screen reader how many tickets the Tickets page lists once typing, a menu or the switch pauses, and how the
 * rows are sorted once the sort changes. One announcement waits at a time. The page calls it once; the wait ends when
 * the page's scope does.
 */
export const useTicketsAnnouncement = () => {
  const { text, filters, archived, sortBy, count, sortSaid } = useTicketsView();
  const { announce } = useAnnounce();
  let timer = 0;

  const later = (say) => {
    clearTimeout(timer);
    timer = setTimeout(say, ANNOUNCE_DELAY);
  };

  watch([text, archived], () => later(() => announce(count.value)));
  watch(filters, () => later(() => announce(count.value)), { deep: true });
  watch(sortBy, () => later(() => announce(sortSaid.value)), { deep: true });
  onScopeDispose(() => clearTimeout(timer));
};
