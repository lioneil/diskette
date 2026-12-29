import { nextTick, useTemplateRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useTicketOf } from '@/composables/useTicketOf.js';
import { useWikiBacklinkOpener } from '@/composables/useWikiBacklinkOpener.js';
import { useWikiLinks } from '@/composables/useWikiLinks.js';
import { useWikiRevisit } from '@/composables/useWikiRevisit.js';

// The views that stay as they are with no page on screen, so their message can take the focus.
const WITHOUT_PAGE = new Set(['missing', 'deleted', 'moved', 'no-home', 'no-pages']);

/**
 * The focus on the wiki page. A page that opens by an action in the wiki takes it on its heading and is announced, and
 * so does the title of the message shown for a page that is not there, while the first load of an address moves nothing.
 * A repaint of the text, as after a live edit, puts it back where it was, and so does the return of a page that went
 * from disk.
 *
 * @param {import('vue').ComputedRef<{ title: string, content: string } | null>} page - The page on screen.
 * @param {import('vue').ComputedRef<string>} view - What is shown, `page` when the page is on screen.
 * @param {() => boolean} isCovered - Whether an editor or a dialog covers the page, which keeps the focus it has.
 * @returns {{
 *   focusHeading: () => void,
 *   focusTicketLink: (code: string) => void,
 * }} The function that focuses the page's heading, or the message's title when there is no page, once either is on
 *   screen, and the function that focuses the page's link to a ticket, or the heading when the page has none. The
 *   component's root must carry the template ref `root`.
 */
export const useWikiPageFocus = (page, view, isCovered) => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const root = useTemplateRef('root');
  const route = useRoute();
  const { isWiki } = useTicketOf();
  const { announce } = useAnnounce();
  const { paths } = useWikiLinks();
  const { revisits } = useWikiRevisit();
  const { takeOpener } = useWikiBacklinkOpener();
  let isWanted = false;
  let isOpening = false;
  /** @type {{ address: string, href: string | null } | null} The focus that was in the text, to be given back. */
  let lost = null;

  /**
   * Focuses the heading that the address names, else the page's, or the message's title, or else the whole page, without
   * moving the page.
   */
  const toHeading = () => {
    const element = root.value?.$el;
    const named =
      page.value && route.hash && element?.querySelector(`[data-anchor="${CSS.escape(route.hash.slice(1))}"]`);
    // With no page the footer stays mounted out of sight, and it can have a heading of its own.
    const heading = /** @type {HTMLElement | undefined} */ (
      named || (element?.querySelector(page.value ? 'h1' : '.empty-state-title') ?? element)
    );
    if (!heading) return null;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    return heading;
  };

  /** Focuses the heading if a caller still waits for it and there is a page or a message to take it. */
  const tryFocus = async () => {
    if (!isWanted) return;
    // The view settles and the text is painted in the next draw, and a closing sheet leaves the page inert until then.
    await nextTick();
    if (!isWanted || !(page.value || WITHOUT_PAGE.has(view.value))) return;
    const isAnnounced = isOpening;
    isWanted = false;
    isOpening = false;
    // Asked here, after the draw, so a move that closes the editor still gets its heading focused.
    if (isCovered()) return;
    const heading = toHeading();
    if (isAnnounced && heading) announce(page.value?.title ?? heading.textContent.trim());
  };

  watch([page, view], tryFocus, { flush: 'post' });

  const focusHeading = () => {
    isWanted = true;
    tryFocus();
  };

  // The address is watched, and not the page it resolves to, so that a page added or removed on disk moves nothing.
  watch(
    () => route.path,
    () => {
      lost = null;
      if (!isWiki(route)) return;
      isOpening = true;
      focusHeading();
    },
  );

  // A followed link to a heading of the open page. Back and Forward follow no link, so they move no focus here.
  watch(revisits, () => {
    if (route.hash) focusHeading();
  });

  // The backlink row that opened the ticket comes before the page's own link to it.
  const focusTicketLink = (code) => {
    const link =
      takeOpener(code) ??
      /** @type {HTMLElement | null} */ (root.value?.$el.querySelector(`a[data-ticket="${CSS.escape(code)}"]`));
    if (link) link.focus({ preventScroll: true });
    else focusHeading();
  };

  // A repaint replaces every element of the text, the focused one included, and a page gone from disk takes its text
  // with it until it returns.
  watch([() => page.value?.content, () => JSON.stringify(paths.value)], async () => {
    const element = root.value?.$el;
    const held = /** @type {HTMLElement | null} */ (document.activeElement);
    if (held?.closest('.markdown') && element?.contains(held)) {
      lost = { address: route.path, href: held.getAttribute('href') };
    }
    if (!lost) return;
    await nextTick();
    if (!page.value || !lost) return;
    const { address, href } = lost;
    lost = null;
    if (route.path !== address || document.activeElement !== document.body) return;
    const link = /** @type {HTMLElement | null} */ (
      href ? element.querySelector(`.markdown a[href="${CSS.escape(href)}"]`) : null
    );
    if (link) link.focus({ preventScroll: true });
    else toHeading();
  });

  return { focusHeading, focusTicketLink };
};
