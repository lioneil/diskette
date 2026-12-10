import { inject, nextTick, onScopeDispose, provide, ref, toValue, watch } from 'vue';

const KEY = Symbol('selection-bar-compact');

/**
 * Tells a selection bar's actions whether to show their icons alone. Given the bar's elements, it measures the labeled
 * bar on mount, when the strip's width changes and when `watched` changes, and provides the result to the actions below
 * it. A change of the tray's own size never starts a fit. Called with none, it returns the state the enclosing
 * `SelectionBar` provided, or a state that stays false when there is none.
 *
 * @param {object} [fit] - The elements to measure.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} fit.strip - The element that spans the window
 *   and centers the tray.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} fit.tray - The element that holds the
 *   actions, undefined while the bar is closed.
 * @param {import('vue').MaybeRefOrGetter<unknown[]>} fit.watched - The values whose change starts a fit, such as the
 *   count text.
 * @returns {import('vue').Ref<boolean>} Whether the actions show their icons alone.
 */
export const useSelectionBarCompact = (fit) => {
  if (!fit) return inject(KEY, ref(false));

  const { strip, tray, watched } = fit;
  const isCompact = ref(false);
  /** @type {ResizeObserver | null} */
  let observer = null;
  let width = 0;
  let run = 0;

  provide(KEY, isCompact);

  // Labels show while measuring, so the width read is the labeled one. The tray's scrollWidth is its content width
  // plus padding, whatever its max-width clips, and the border is added back. The room is the strip's width less the
  // 24 px the tray's max-width leaves (calc(100% - var(--space-6))).
  const measure = async () => {
    run += 1;
    const mine = run;
    const bar = toValue(strip);
    const box = toValue(tray);
    if (!bar || !box) return;
    if (isCompact.value) {
      isCompact.value = false;
      await nextTick();
      if (mine !== run) return;
    }
    const labeled = box.scrollWidth + (box.offsetWidth - box.clientWidth);
    isCompact.value = labeled > bar.clientWidth - 24;
  };

  // Starts a fit when the strip's width has changed since the last one.
  const onResize = () => {
    const el = toValue(strip);
    if (!el || el.clientWidth === width) return;
    width = el.clientWidth;
    measure();
  };

  watch(
    () => toValue(strip),
    (el) => {
      observer?.disconnect();
      observer = null;
      if (!el) return;
      width = el.clientWidth;
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(onResize);
        observer.observe(el);
      }
    },
    { immediate: true },
  );
  watch(() => [toValue(tray), ...toValue(watched)], measure, { immediate: true, flush: 'post' });

  onScopeDispose(() => {
    run += 1;
    observer?.disconnect();
  });

  return isCompact;
};
