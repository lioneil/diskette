import { computed, nextTick, onScopeDispose, ref, toValue, watch } from 'vue';

/**
 * Counts how many of a row's chips fit whole in the box that holds them. Every chip up to `max` is drawn, then one is
 * dropped at a time until the box no longer overflows, so the rest can be counted in a "+N" chip. The count is fitted
 * on mount, when the items change, when what shares the row with the box changes and when the row's width changes. A
 * change of height, or of the box's own width from a new count, never starts a fit. With no chip left, the "+N" chip is
 * dropped too while `within` overflows.
 *
 * @param {import('vue').Ref<HTMLElement | null | undefined>} box - The element that holds the chips and clips them, null until it mounts.
 * @param {import('vue').Ref<HTMLElement | null | undefined>} row - The element whose width decides the room, null until it mounts.
 * @param {import('vue').MaybeRefOrGetter<string[] | undefined>} items - The chips' texts, in order.
 * @param {number} max - The most chips to show.
 * @param {() => unknown} [beside] - Returns what takes room in the row beside the box, so a change to it starts a fit.
 * @param {import('vue').Ref<HTMLElement | null | undefined>} [within] - The element that overflows when the row has no
 *   room for the "+N" chip. When omitted, the chip always shows.
 * @returns {{
 *   shown: import('vue').ComputedRef<string[]>,
 *   hidden: import('vue').ComputedRef<string[]>,
 *   isCountShown: import('vue').Ref<boolean>,
 * }} The items that fit whole, the rest, and whether the chip that counts the rest has room.
 */
export const useChipFit = (box, row, items, max, beside, within) => {
  const count = ref(max);
  const isCountShown = ref(true);
  const shown = computed(() => (toValue(items) ?? []).slice(0, count.value));
  const hidden = computed(() => (toValue(items) ?? []).slice(count.value));
  let observer = null;
  let width = 0;
  let run = 0;

  // Starts again from the most chips and drops one at a time while the box overflows. A newer run replaces this one.
  const fit = async () => {
    run += 1;
    const mine = run;
    count.value = Math.min(max, (toValue(items) ?? []).length);
    isCountShown.value = true;
    await nextTick();
    while (mine === run && count.value > 0 && box.value && box.value.scrollWidth > box.value.clientWidth) {
      count.value -= 1;
      await nextTick();
    }
    const holder = within?.value;
    if (mine === run && count.value === 0 && holder && holder.scrollWidth > holder.clientWidth) {
      isCountShown.value = false;
    }
  };

  const onResize = () => {
    const el = row.value;
    if (!el || el.clientWidth === width) return;
    width = el.clientWidth;
    fit();
  };

  watch(
    row,
    (el) => {
      observer?.disconnect();
      observer = null;
      if (!el) return;
      width = el.clientWidth;
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(onResize);
        observer.observe(el);
      }
      fit();
    },
    { immediate: true },
  );
  watch(() => toValue(items)?.slice(), fit);
  if (beside) watch(beside, fit);

  onScopeDispose(() => {
    run += 1;
    observer?.disconnect();
  });

  return { shown, hidden, isCountShown };
};
