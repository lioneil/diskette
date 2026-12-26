import { ref, toValue, watch } from 'vue';

/**
 * Keeps an element as tall as it was when a state began, so a dialog does not shrink and move while its list narrows.
 *
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null>} element - The element to measure.
 * @param {() => boolean} isHeld - Whether the height is held.
 * @returns {{ height: import('vue').Ref<number | null> }} The height in pixels while it is held, and null otherwise.
 */
export const useHeldHeight = (element, isHeld) => {
  /** @type {import('vue').Ref<number | null>} */
  const height = ref(null);
  // The watcher runs before the page is drawn again, so the element still has its earlier height.
  watch(isHeld, (held) => {
    height.value = held ? (toValue(element)?.offsetHeight ?? null) : null;
  });
  return { height };
};
