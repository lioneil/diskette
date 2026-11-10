import { onScopeDispose, ref, watch } from 'vue';

// How far a fractional scroll position may fall short of an edge and still count as at it, in pixels.
const TOLERANCE = 1;

/**
 * Tells whether a sideways scroller has more content past its start and past its end, so edge fades can show where it
 * scrolls. The edges are read when the scroller mounts, when it scrolls and when it or its first child resizes.
 *
 * @param {import('vue').Ref<HTMLElement | null | undefined>} scroller - The scrolling element, null until it mounts.
 * @returns {{ moreStart: import('vue').Ref<boolean>, moreEnd: import('vue').Ref<boolean> }} Whether content is hidden before the start and past the end.
 */
export const useSlideGroup = (scroller) => {
  const moreStart = ref(false);
  const moreEnd = ref(false);
  let observer = null;

  const update = () => {
    const el = scroller.value;
    if (!el) return;
    moreStart.value = el.scrollLeft > TOLERANCE;
    moreEnd.value = el.scrollLeft + el.clientWidth < el.scrollWidth - TOLERANCE;
  };

  const detach = (el) => {
    el?.removeEventListener('scroll', update);
    observer?.disconnect();
    observer = null;
  };

  watch(
    scroller,
    (el, previous) => {
      detach(previous);
      if (!el) return;
      el.addEventListener('scroll', update, { passive: true });
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(update);
        observer.observe(el);
        if (el.firstElementChild) observer.observe(el.firstElementChild);
      }
      update();
    },
    { immediate: true },
  );

  onScopeDispose(() => detach(scroller.value));

  return { moreStart, moreEnd };
};
