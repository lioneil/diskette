import { nextTick, toValue, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useTicketOf } from '@/composables/useTicketOf.js';

// Where each history entry was scrolled to, by the entry's position in the history. It outlives the wiki, so Back from
// another page of the board returns to the same place.
const positions = new Map();

/**
 * Scrolls the wiki page as a browser scrolls a document: to the address's heading, to where a history entry was left
 * when it is returned to, and to the top of any other page. A change of the query alone moves nothing.
 *
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} scroller - The element that scrolls the page.
 * @param {import('vue').MaybeRefOrGetter<boolean>} isReady - Whether the page the address opens is on screen.
 */
export const useWikiScroll = (scroller, isReady) => {
  const route = useRoute();
  const { isWiki } = useTicketOf();
  let entry = 0;
  let path = route.path;
  let hash = route.hash;
  /** @type {{ top?: number, anchor?: string } | null} The move that waits for the page to be on screen. */
  let wanted = null;

  /** Works out where the entry arrived at is to be scrolled to, null to stay. */
  const arrive = (isNewPath) => {
    // vue-router writes both keys into the history state: `forward` is set on an entry that was left by a push.
    const { position, forward } = window.history.state ?? {};
    entry = position;
    if (!forward) positions.delete(entry);
    const top = positions.get(entry);
    if (top !== undefined) return { top };
    if (route.hash) return { anchor: route.hash.slice(1) };
    return isNewPath ? { top: 0 } : null;
  };

  /** Makes the waiting move once the page is on screen. */
  const move = async () => {
    if (!wanted || !toValue(isReady)) return;
    // The text is painted after the page arrives.
    await nextTick();
    const element = toValue(scroller);
    if (!element || !wanted || !toValue(isReady)) return;
    if (wanted.anchor === undefined) element.scrollTop = wanted.top;
    else {
      const name = CSS.escape(wanted.anchor);
      element.querySelector(`[data-anchor="${name}"], [id="${name}"]`)?.scrollIntoView({ block: 'start' });
    }
    wanted = null;
  };

  // Run as the address changes, while the old page is still drawn and can be measured.
  watch(
    () => route.fullPath,
    () => {
      const element = toValue(scroller);
      // A page still waiting to be scrolled has no position of its own yet.
      if (element && !wanted) positions.set(entry, element.scrollTop);
      if (!isWiki(route)) return;
      const isNewPath = route.path !== path;
      if (isNewPath || route.hash !== hash) wanted = arrive(isNewPath) ?? wanted;
      else entry = window.history.state?.position;
      path = route.path;
      hash = route.hash;
      move();
    },
    { flush: 'sync' },
  );

  wanted = arrive(true);
  watch(() => toValue(isReady), move, { immediate: true, flush: 'post' });
};
