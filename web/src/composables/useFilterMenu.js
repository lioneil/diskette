import { computed } from 'vue';

/**
 * Provides one filter menu.
 *
 * @param {() => { value: string, label: string, prio?: string, handle?: string, nobody?: boolean, type?: string, pinned?: boolean, resolved?: boolean, separator?: boolean }[]} options - Returns
 *   the menu's entries, `{ separator: true }` drawing a line between them.
 * @param {import('vue').Ref<string[]>} selection - Holds the chosen values.
 * @returns {{
 *   items: import('vue').ComputedRef<{ key?: string, label?: string, handle?: string, nobody?: boolean, prio?: string, type?: string, pinned?: boolean, resolved?: boolean, separator?: boolean, checked?: boolean }[]>,
 *   pick: (value: string) => void,
 *   pickAll: (values: string[], on: boolean) => void,
 * }} The menu's entries, each marked when chosen, and the function that toggles a value: the selection without it
 *   when it holds it, with it added otherwise, and the function that adds the given values to the selection
 *   when `on` is true and removes only those values otherwise.
 */
export const useFilterMenu = (options, selection) => {
  const items = computed(() =>
    options().map((o) =>
      o.separator
        ? { separator: true }
        : {
            key: o.value,
            label: o.label,
            handle: o.handle,
            nobody: o.nobody,
            prio: o.prio,
            type: o.type,
            pinned: o.pinned,
            resolved: o.resolved,
            checked: selection.value.includes(o.value),
          },
    ),
  );

  // The selection without value when it holds it, with value added otherwise.
  const pick = (value) => {
    selection.value = selection.value.includes(value)
      ? selection.value.filter((v) => v !== value)
      : [...selection.value, value];
  };

  // Adds each value the selection lacks, or removes the given values and keeps the rest.
  const pickAll = (values, on) => {
    selection.value = on
      ? [...selection.value, ...values.filter((v) => !selection.value.includes(v))]
      : selection.value.filter((v) => !values.includes(v));
  };

  return { items, pick, pickAll };
};
