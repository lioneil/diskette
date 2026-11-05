import { computed, useId } from 'vue';

/**
 * Names the hint line of a control and says whether the control has a hint.
 *
 * @param {{ hint: string }} props - The control's props.
 * @returns {{ hintId: string, hasHint: import('vue').ComputedRef<boolean> }} The id of the hint line and whether it has text.
 */
export const useControlHint = (props) => {
  const hintId = useId();
  const hasHint = computed(() => props.hint !== '');

  return { hintId, hasHint };
};
