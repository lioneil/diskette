import { inject, nextTick, onScopeDispose, provide, ref, toValue, watch } from 'vue';

const key = Symbol('selection-bar-compact');

/**
 * Tells a selection bar's actions whether to show their icons alone. Given the bar's elements, it measures the labelled
 * bar on mount, when the strip's width changes and when `watched` changes, and provides the result to the actions below
 * it. A change of the tray's own size never starts a fit. Called with none, it returns the state the enclosing
 * `SelectionBar` provided, or a state that stays false when there is none.
 *
 * @param {object} [fit] - The elements to measure.
 * @param {import('vue').Ref<HTMLElement | null | undefined>} fit.strip - The element that spans the window and centers the tray.
 * @param {import('vue').Ref<HTMLElement | null | undefined>} fit.tray - The element that holds the actions, undefined while the bar is closed.
 * @param {import('vue').MaybeRefOrGetter<unknown[]>} fit.watched - The values whose change starts a fit, such as the count text.
 * @returns {import('vue').Ref<boolean>} Whether the actions show their icons alone.
 */
export const useSelectionBarCompact = (fit) => {
  if (!fit) return inject(key, ref(false));

  const { strip, tray, watched } = fit;
  const compact = ref(false);
  let observer = null;
  let width = 0;
  let run = 0;

  provide(key, compact);

  // Labels show while measuring, so the width read is the labelled one. The tray's scrollWidth is its content width
  // plus padding, whatever its max-width clips, and the border is added back. The room is the strip's width less the
  // 24 px the tray's max-width leaves (calc(100% - var(--space-6))).
  const measure = async () => {
    run += 1;
    const mine = run;
    const bar = strip.value;
    const box = tray.value;
    if (!bar || !box) return;
    if (compact.value) {
      compact.value = false;
      await nextTick();
      if (mine !== run) return;
    }
    const labelled = box.scrollWidth + (box.offsetWidth - box.clientWidth);
    compact.value = labelled > bar.clientWidth - 24;
  };

  const onResize = () => {
    const el = strip.value;
    if (!el || el.clientWidth === width) return;
    width = el.clientWidth;
    measure();
  };

  watch(
    strip,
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
  watch(() => [tray.value, ...toValue(watched)], measure, { immediate: true, flush: 'post' });

  onScopeDispose(() => {
    run += 1;
    observer?.disconnect();
  });

  return compact;
};
