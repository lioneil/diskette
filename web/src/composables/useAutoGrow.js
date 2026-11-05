import { nextTick, onMounted, onScopeDispose, toValue, watch } from 'vue';

/**
 * Makes a textarea's height follow its content. The height is fitted on mount, whenever the text changes and whenever
 * the textarea's width changes, since a narrower box wraps the text onto more lines. Turning `enabled` off clears the
 * height and stops watching the width.
 *
 * @param {import('vue').MaybeRefOrGetter<globalThis.HTMLTextAreaElement | null>} elRef - The textarea, as a template
 *   ref.
 * @param {import('vue').MaybeRefOrGetter<unknown>} source - The value the textarea shows, so a change refits the height.
 * @param {import('vue').MaybeRefOrGetter<boolean>} enabled - Whether the textarea grows.
 */
export const useAutoGrow = (elRef, source, enabled) => {
  let observer;
  let width = 0;
  let frame = 0;

  // The parent keeps its height while the textarea collapses to be measured, so a scrolled ancestor is not clamped.
  const fit = () => {
    const el = toValue(elRef);
    if (!el || !toValue(enabled)) return;
    const parent = el.parentElement;
    const held = parent?.style.minHeight ?? '';
    if (parent) parent.style.minHeight = `${parent.getBoundingClientRect().height}px`;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
    if (parent) parent.style.minHeight = held;
  };

  const connect = () => {
    const el = toValue(elRef);
    if (!el || observer) return;
    width = el.clientWidth;
    observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    observer.observe(el);
  };

  const disconnect = () => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    observer = undefined;
  };

  onMounted(() => {
    fit();
    if (toValue(enabled)) connect();
  });
  onScopeDispose(disconnect);
  watch(
    () => toValue(source),
    () => nextTick(fit),
  );
  watch(
    () => toValue(enabled),
    (on) => {
      if (on) {
        fit();
        connect();
        return;
      }
      disconnect();
      const el = toValue(elRef);
      if (el) el.style.height = '';
    },
  );
};
