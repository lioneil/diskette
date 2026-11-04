import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * Provides the style that points an element's caret at the element with the given id. `--caret-x` is the target's
 * horizontal center, measured from the left edge of the element in the template ref. It is measured on mount and
 * whenever the element's width changes.
 *
 * @param {import('vue').Ref<globalThis.HTMLElement | null>} elRef - The template ref of the element with the caret.
 * @param {string} targetId - The id of the element the caret points at.
 * @returns {import('vue').Ref<Record<string, string>>} The style, empty until the target has been measured.
 */
export const useCaretTo = (elRef, targetId) => {
  const style = ref({});
  let observer;

  const place = () => {
    const target = document.getElementById(targetId);
    if (!target || !elRef.value) return;
    const box = target.getBoundingClientRect();
    style.value = { '--caret-x': `${box.left + box.width / 2 - elRef.value.getBoundingClientRect().left}px` };
  };

  onMounted(() => {
    if (!targetId) return;
    observer = new ResizeObserver(place);
    observer.observe(elRef.value);
  });
  onBeforeUnmount(() => observer?.disconnect());

  return style;
};
