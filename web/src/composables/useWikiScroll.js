import { nextTick, toValue, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useTicketOf } from '@/composables/useTicketOf.js';
import { useWikiPlace } from '@/composables/useWikiPlace.js';
import { useWikiRevisit } from '@/composables/useWikiRevisit.js';

// Where each history entry was scrolled to, by the entry's position in the history. It outlives the wiki, so Back from
// another page of the board returns to the same place.
const positions = new Map();

/**
 * Scrolls the wiki page as a browser scrolls a document: to the address's heading, to where a history entry was left
 * when it is returned to, and to the top of any other page. A link to the address already open moves there again, and a
 * page that went from disk and came back returns to where it was. A change of the query alone moves nothing.
 *
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} scroller - The element that scrolls the page.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} content - The element in it that holds the
 *   texts.
 * @param {import('vue').MaybeRefOrGetter<string>} shown - The path of the page on screen, empty while there is none.
 * @param {import('vue').MaybeRefOrGetter<boolean>} isGone - Whether the page on screen was removed from disk.
 */
export const useWikiScroll = (scroller, content, shown, isGone) => {
  const route = useRoute();
  const { isWiki } = useTicketOf();
  const { revisits } = useWikiRevisit();
  const place = useWikiPlace(scroller, content);
  let entry = 0;
  let path = route.path;
  let hash = route.hash;
  // The page last on screen, which is already gone from `shown` when its removal is reported.
  let page = '';
  /** @type {{ top?: number, anchor?: string, page?: string } | null} The move that waits for the page to be on screen. */
  let wanted = null;

  /** The place the address itself names: its heading, else the top. */
  const named = () => (route.hash ? { anchor: route.hash.slice(1) } : { top: 0 });

  /** Works out where the entry arrived at is to be scrolled to. */
  const arrive = () => {
    // vue-router writes both keys into the history state: `forward` is set on an entry that was left by a push.
    const { position, forward } = window.history.state ?? {};
    entry = position;
    if (!forward) positions.delete(entry);
    const top = positions.get(entry);
    return top === undefined ? named() : { top };
  };

  /** Makes the waiting move once the page is on screen. */
  const move = async () => {
    if (!wanted || !toValue(shown)) return;
    // The text is painted after the page arrives.
    await nextTick();
    const onScreen = toValue(shown);
    if (!toValue(scroller) || !wanted || !onScreen) return;
    // Another page can answer the address of one that went, as a README does for the home page.
    place.keep(wanted.page && wanted.page !== onScreen ? { top: 0 } : wanted);
    wanted = null;
  };

  // Run as the address changes, while the old page is still drawn and can be measured.
  watch(
    () => route.fullPath,
    () => {
      // A page still waiting to be scrolled has no position of its own yet.
      if (toValue(scroller) && !wanted) positions.set(entry, place.top());
      place.drop();
      if (!isWiki(route)) return;
      if (route.path !== path || route.hash !== hash) wanted = arrive();
      else entry = window.history.state?.position;
      path = route.path;
      hash = route.hash;
      move();
    },
    { flush: 'sync' },
  );

  // Run as the page goes, before the message that takes its place shortens the column.
  watch(
    () => toValue(isGone),
    (isRemoved) => {
      if (!isRemoved) return;
      wanted ??= { top: place.top(), page };
      place.drop();
    },
    { flush: 'sync' },
  );

  watch(revisits, () => {
    wanted = named();
    move();
  });

  wanted = arrive();
  watch(
    () => toValue(shown),
    (now) => {
      if (now) page = now;
      move();
    },
    { immediate: true, flush: 'post' },
  );
};
