import { computed } from 'vue';

/**
 * Provides one filter menu.
 *
 * @param {() => { value: string, label: string, prio?: string, handle?: string, nobody?: boolean, type?: string }[]} options - Returns
 *   the menu's entries.
 * @param {import('vue').Ref<string[]>} selection - Holds the chosen values.
 * @returns {{
 *   items: import('vue').ComputedRef<{ key: string, label: string, handle?: string, nobody?: boolean, prio?: string, type?: string, checked: boolean }[]>,
 *   pick: (value: string) => void,
 * }} The menu's entries, each marked when chosen, and the function that toggles a value: the selection without it
 *   when it holds it, with it added otherwise.
 */
export const useFilterMenu = (options, selection) => {
  const items = computed(() =>
    options().map((o) => ({
      key: o.value,
      label: o.label,
      handle: o.handle,
      nobody: o.nobody,
      prio: o.prio,
      type: o.type,
      checked: selection.value.includes(o.value),
    })),
  );

  // The selection without value when it holds it, with value added otherwise.
  const pick = (value) => {
    selection.value = selection.value.includes(value)
      ? selection.value.filter((v) => v !== value)
      : [...selection.value, value];
  };

  return { items, pick };
};
