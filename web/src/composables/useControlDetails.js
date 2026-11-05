import { computed } from 'vue';

/**
 * Decides how a control treats the line under its box that holds the hint or the errors.
 *
 * @param {{ hideDetails: boolean | 'auto' }} props - The control's props.
 * @returns {{
 *   hasDetails: import('vue').ComputedRef<boolean>,
 *   reservesDetails: import('vue').ComputedRef<boolean>,
 * }} Whether the line is rendered, and whether it keeps its height while empty.
 */
export const useControlDetails = (props) => {
  const hasDetails = computed(() => props.hideDetails !== true);
  const reservesDetails = computed(() => props.hideDetails === false);

  return { hasDetails, reservesDetails };
};
