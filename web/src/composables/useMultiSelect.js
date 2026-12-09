import { computed, shallowRef, toValue, watch } from 'vue';

/**
 * Provides a selection of codes taken from an ordered list, with a range from the last toggled code. A range is the codes
 * selected when the anchor was set plus every code from the anchor to the end of the range, so moving the end back
 * toward the anchor shrinks it. A code that leaves the list is dropped and is not selected again when it returns.
 *
 * @param {import('vue').MaybeRefOrGetter<string[]>} order - The codes that can be selected, in range order.
 * @returns {{
 *   selected: import('vue').ComputedRef<string[]>,
 *   isSelected: (code: string) => boolean,
 *   toggle: (code: string) => void,
 *   extendTo: (code: string) => void,
 *   selectMany: (codes: string[]) => void,
 *   clear: () => void,
 *   count: import('vue').ComputedRef<number>,
 * }} The selected codes in the order of the list, the test for one code, the toggle that also sets the anchor, the
 *   range selection from the anchor, the function that selects several codes, the function that empties the selection,
 *   and the number selected.
 */
export const useMultiSelect = (order) => {
  const codes = () => toValue(order);
  const chosen = shallowRef(new Set());
  let anchor = null;
  // The selection as it stood when the anchor was last set, which a range is added to.
  let base = new Set();

  const selected = computed(() => codes().filter((c) => chosen.value.has(c)));
  const count = computed(() => selected.value.length);

  watch(codes, (list) => {
    chosen.value = new Set([...chosen.value].filter((c) => list.includes(c)));
    base = new Set([...base].filter((c) => list.includes(c)));
    if (!list.includes(anchor)) anchor = null;
  });

  const isSelected = (code) => chosen.value.has(code);

  const toggle = (code) => {
    if (!codes().includes(code)) return;
    const next = new Set(chosen.value);
    if (!next.delete(code)) next.add(code);
    chosen.value = next;
    anchor = code;
    base = next;
  };

  const extendTo = (code) => {
    const list = codes();
    const to = list.indexOf(code);
    if (to < 0) return;
    const from = list.indexOf(anchor);
    if (from < 0) return toggle(code);
    const [low, high] = from < to ? [from, to] : [to, from];
    chosen.value = new Set([...base, ...list.slice(low, high + 1)]);
  };

  const selectMany = (many) => {
    const list = codes();
    chosen.value = new Set(many.filter((c) => list.includes(c)));
    base = chosen.value;
  };

  const clear = () => {
    chosen.value = new Set();
    base = new Set();
    anchor = null;
  };

  return { selected, isSelected, toggle, extendTo, selectMany, clear, count };
};
