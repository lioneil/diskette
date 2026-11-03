import { computed } from 'vue';

// One filter menu. options returns its { value, label, prio?, handle?, nobody? } entries and selection is the ref
// holding the chosen values. items are the menu's entries, each marked when chosen; pick toggles a value.
export const useFilterMenu = (options, selection) => {
  const items = computed(() =>
    options().map((o) => ({
      key: o.value,
      label: o.label,
      handle: o.handle,
      nobody: o.nobody,
      prio: o.prio,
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
