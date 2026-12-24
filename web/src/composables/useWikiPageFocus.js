import { nextTick, useTemplateRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useTicketOf } from '@/composables/useTicketOf.js';
import { useWikiLinks } from '@/composables/useWikiLinks.js';

/**
 * The focus on the wiki page. A page that opens by an action in the wiki takes it on its heading and is announced,
 * while the first load of an address moves nothing. A repaint of the text, as after a live edit, puts it back where it
 * was.
 *
 * @param {import('vue').ComputedRef<{ title: string, content: string } | null>} page - The page on screen.
 * @returns {{
 *   focusHeading: () => void,
 *   focusTicketLink: (code: string) => void,
 * }} The function that focuses the page's heading, once it has loaded when it has not yet, and the function that
 *   focuses the page's link to a ticket, or the heading when the page has none. The component's root must carry the
 *   template ref `root`.
 */
export const useWikiPageFocus = (page) => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const root = useTemplateRef('root');
  const route = useRoute();
  const { isWiki } = useTicketOf();
  const { announce } = useAnnounce();
  const { paths } = useWikiLinks();
  let isWanted = false;
  let isOpening = false;

  /** Focuses the heading, or the whole page where there is none, without moving the page. */
  const toHeading = () => {
    const element = root.value?.$el;
    const heading = element?.querySelector('h1') ?? element;
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };

  /** Focuses the heading if a caller still waits for it and the page is on screen. */
  const tryFocus = async () => {
    if (!isWanted || !page.value) return;
    const { title } = page.value;
    const isAnnounced = isOpening;
    isWanted = false;
    isOpening = false;
    // The text is painted after the page arrives, and a closing sheet leaves the page inert until the next draw.
    await nextTick();
    toHeading();
    if (isAnnounced) announce(title);
  };

  watch(page, tryFocus, { flush: 'post' });

  const focusHeading = () => {
    isWanted = true;
    tryFocus();
  };

  // The address is watched, and not the page it resolves to, so that a page added or removed on disk moves nothing.
  watch(
    () => route.path,
    () => {
      if (!isWiki(route)) return;
      isOpening = true;
      focusHeading();
    },
  );

  const focusTicketLink = (code) => {
    const link = /** @type {HTMLElement | null} */ (
      root.value?.$el.querySelector(`a[data-ticket="${CSS.escape(code)}"]`)
    );
    if (link) link.focus({ preventScroll: true });
    else focusHeading();
  };

  // A repaint replaces every element of the text, the focused one included.
  watch([() => page.value?.content, () => JSON.stringify(paths.value)], async () => {
    const element = root.value?.$el;
    const held = /** @type {HTMLElement | null} */ (document.activeElement);
    if (!held?.closest('.markdown') || !element?.contains(held)) return;
    const address = route.path;
    const href = held.getAttribute('href');
    await nextTick();
    // A page that went from disk has no text to give the focus back to.
    if (!page.value || held.isConnected || route.path !== address || document.activeElement !== document.body) return;
    const link = /** @type {HTMLElement | null} */ (
      href ? element.querySelector(`.markdown a[href="${CSS.escape(href)}"]`) : null
    );
    if (link) link.focus({ preventScroll: true });
    else toHeading();
  });

  return { focusHeading, focusTicketLink };
};
