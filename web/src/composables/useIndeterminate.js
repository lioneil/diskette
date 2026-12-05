import { watchEffect } from 'vue';

/**
 * Writes a checkbox's `indeterminate` property from a flag, since the property has no attribute.
 *
 * @param {import('vue').Ref<HTMLInputElement | null>} input - The checkbox input element.
 * @param {{ indeterminate: boolean }} props - The control's props.
 * @returns {void}
 */
export const useIndeterminate = (input, props) => {
  watchEffect(() => {
    if (input.value) input.value.indeterminate = props.indeterminate;
  });
};
