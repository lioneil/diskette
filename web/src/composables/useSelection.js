import { computed, toValue } from 'vue';

/**
 * Reads and writes the checked state of a checkbox, a radio or a switch.
 *
 * @param {object} options - The model and what the control stands for.
 * @param {import('vue').Ref<unknown>} options.model - The model the control reads and writes.
 * @param {import('vue').MaybeRefOrGetter<'checkbox' | 'radio'>} options.kind - The kind of control.
 * @param {import('vue').MaybeRefOrGetter<unknown>} options.value - The value a radio or a checkbox in a group stands for.
 * @param {import('vue').MaybeRefOrGetter<unknown>} options.trueValue - The model value of a checked single checkbox.
 * @param {import('vue').MaybeRefOrGetter<unknown>} options.falseValue - The model value of an unchecked single checkbox.
 * @returns {{
 *   isChecked: import('vue').ComputedRef<boolean>,
 *   select: (checked: boolean) => void,
 * }} Whether the control is checked, and the action that sets the model from a change.
 */
export const useSelection = ({ model, kind, value, trueValue, falseValue }) => {
  const isChecked = computed(() => {
    if (toValue(kind) === 'radio') return model.value === toValue(value);
    if (Array.isArray(model.value)) return model.value.includes(toValue(value));

    return model.value === toValue(trueValue);
  });

  const select = (checked) => {
    if (toValue(kind) === 'radio') {
      model.value = toValue(value);
    } else if (Array.isArray(model.value)) {
      const others = model.value.filter((item) => item !== toValue(value));
      model.value = checked ? [...others, toValue(value)] : others;
    } else {
      model.value = checked ? toValue(trueValue) : toValue(falseValue);
    }
  };

  return { isChecked, select };
};
