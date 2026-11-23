import { onScopeDispose, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

// How long a change pauses before the count or the sort is announced.
const ANNOUNCE_DELAY = 500;

/**
 * Tells a screen reader how many tickets the Tickets page lists once typing, a menu or the switch pauses, and how the
 * rows are sorted once the sort changes. A count waits for the archived fetch to settle, so it is the count after the
 * switch changed. One announcement waits at a time. The page calls it once; the wait ends when the page's scope does.
 */
export const useTicketsAnnouncement = () => {
  const { text, filters, archived, sortBy, count, sortSaid, isFetchingArchive } = useTicketsView();
  const { announce } = useAnnounce();
  let timer = 0;
  let stopWaiting = () => {};

  const later = (say) => {
    clearTimeout(timer);
    stopWaiting();
    timer = setTimeout(say, ANNOUNCE_DELAY);
  };

  // While the archived list is on its way the count is not final, so the announcement follows the fetch.
  const sayCount = () => {
    if (!isFetchingArchive.value) {
      announce(count.value);
      return;
    }
    stopWaiting = watch(isFetchingArchive, () => announce(count.value), { once: true });
  };

  watch([text, archived], () => later(sayCount));
  watch(filters, () => later(sayCount), { deep: true });
  watch(sortBy, () => later(() => announce(sortSaid.value)), { deep: true });
  onScopeDispose(() => {
    clearTimeout(timer);
    stopWaiting();
  });
};
