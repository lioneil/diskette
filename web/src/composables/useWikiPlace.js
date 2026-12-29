import { onMounted, onScopeDispose, toValue } from 'vue';

// Any of these says the reader has taken over. A press on a scrollbar arrives as a pointerdown too.
const INPUTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

// A repaint takes a text's nodes away together, while a drawn diagram takes the place of the one block that was its
// source.
const isRepaint = (record) =>
  /** @type {Element} */ (record.target).classList.contains('markdown') && record.removedNodes.length > 1;

/**
 * Keeps a place in the scrolled wiki page while the content changes height, as when a diagram is drawn or an image
 * arrives late, until the reader acts. A repaint of a text, as after a live edit, keeps where the reader is.
 *
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} scroller - The element that scrolls.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} content - The element in it that holds the
 *   texts and changes height with them.
 * @returns {{
 *   keep: (place: { top?: number, anchor?: string }) => void,
 *   drop: () => void,
 *   top: () => number,
 * }} The function that scrolls to a scroll position or a heading's anchor and keeps it, the function that lets go of
 *   it, and the function that returns the scroll position the page is at, or is kept at.
 */
export const useWikiPlace = (scroller, content) => {
  /** @type {{ top?: number, anchor?: string } | null} */
  let held = null;
  // Where the page was last seen. A repaint shortens the page and the browser moves it at once, while the scroll event
  // that says so comes later, so this still tells where the reader was.
  let last = 0;
  // Where the last move to the kept place ended, and how tall the page was then.
  let moved = 0;
  let height = 0;
  // How tall the content above and around the list of backlinks was then.
  let around = 0;
  /** @type {ResizeObserver | null} */
  let resizes = null;
  /** @type {MutationObserver | null} */
  let repaints = null;

  /** The content's height without the list of backlinks under the text, which arrives late. */
  const heightAround = () => {
    const element = toValue(content);
    const list = /** @type {HTMLElement | null} */ (element.querySelector('[data-component="WikiBacklinks"]'));
    return element.offsetHeight - (list?.offsetHeight ?? 0);
  };

  /** Scrolls to the place being kept, when there is one. */
  const apply = () => {
    const element = toValue(scroller);
    if (!element || !held) return;
    if (held.anchor === undefined) element.scrollTop = held.top;
    else {
      const name = CSS.escape(held.anchor);
      element.querySelector(`[data-anchor="${name}"], [id="${name}"]`)?.scrollIntoView({ block: 'start' });
    }
    moved = element.scrollTop;
    height = element.scrollHeight;
    around = heightAround();
  };

  // A heading stays where it is when only the backlinks under it change height, though a page that ends near it could
  // now scroll further. A scroll position is still made again, since it may be one the list's height lets the page reach.
  const resized = () => {
    if (held?.anchor !== undefined && heightAround() === around) height = toValue(scroller).scrollHeight;
    else apply();
  };

  const keep = (place) => {
    held = place;
    apply();
  };

  const drop = () => {
    held = null;
  };

  const top = () => held?.top ?? toValue(scroller).scrollTop;

  const see = () => {
    const { scrollTop, scrollHeight } = toValue(scroller);
    last = scrollTop;
    // A move that no change of height explains was made by something else, as a find in the page makes one, with no
    // input the page can hear.
    if (held && scrollHeight === height && scrollTop !== moved) drop();
  };

  onMounted(() => {
    toValue(scroller).addEventListener('scroll', see, { passive: true });
    for (const name of INPUTS) window.addEventListener(name, drop, { capture: true, passive: true });
    resizes = new ResizeObserver(resized);
    resizes.observe(toValue(content));
    repaints = new MutationObserver((records) => {
      if (!held && records.some(isRepaint)) keep({ top: last });
    });
    repaints.observe(toValue(content), { childList: true, subtree: true });
  });

  onScopeDispose(() => {
    toValue(scroller)?.removeEventListener('scroll', see);
    for (const name of INPUTS) window.removeEventListener(name, drop, { capture: true });
    resizes?.disconnect();
    repaints?.disconnect();
  });

  return { keep, drop, top };
};
