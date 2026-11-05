import { computed, toValue } from 'vue';

/**
 * Chooses what describes a control: its errors replace its hint while it has any.
 *
 * @param {{
 *   hintId: string,
 *   hasHint: import('vue').MaybeRefOrGetter<boolean>,
 *   errorId?: string,
 *   isInvalid?: import('vue').MaybeRefOrGetter<boolean>,
 * }} ids - The ids of the hint and of the error list, and whether each has content.
 * @returns {{
 *   describedBy: import('vue').ComputedRef<string | undefined>,
 *   showsHint: import('vue').ComputedRef<boolean>,
 * }} The id that describes the control and whether the hint shows.
 */
export const useDescribedBy = ({ hintId, hasHint, errorId, isInvalid }) => {
  const showsHint = computed(() => toValue(hasHint) && !toValue(isInvalid));
  const describedBy = computed(() => {
    if (toValue(isInvalid)) return errorId;

    return showsHint.value ? hintId : undefined;
  });

  return { describedBy, showsHint };
};
