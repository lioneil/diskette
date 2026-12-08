import { computed, ref, toValue } from 'vue';

/**
 * Gives a row the tooltip of its label: the hint when it has one, else the full label while the label is cut with an
 * ellipsis. A title only shows on hover, so the label is measured when the pointer enters the row.
 *
 * @param {import('vue').MaybeRefOrGetter<globalThis.HTMLElement | null | undefined>} text - The element that holds the label and clips it.
 * @param {import('vue').MaybeRefOrGetter<string>} label - The full label.
 * @param {import('vue').MaybeRefOrGetter<string | undefined>} hint - The row's own tooltip, which wins.
 * @returns {{ title: import('vue').ComputedRef<string | undefined>, measure: () => void }} The title to bind, and the
 *   function that measures the label, called when the pointer enters the row.
 */
export const useCutTitle = (text, label, hint) => {
  const isCut = ref(false);
  const title = computed(() => toValue(hint) || (isCut.value ? toValue(label) : '') || undefined);
  const measure = () => {
    const el = toValue(text);
    isCut.value = !!el && el.scrollWidth > el.clientWidth;
  };
  return { title, measure };
};
