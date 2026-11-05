import { computed, useAttrs, useId } from 'vue';

/**
 * Names a control's native element: the id the consumer passed, or a generated one.
 *
 * @returns {{ controlId: import('vue').ComputedRef<string> }} The id for the element and for its label's `for`.
 */
export const useControlId = () => {
  const attrs = useAttrs();
  const generatedId = useId();
  const controlId = computed(() => /** @type {string | undefined} */ (attrs.id) ?? generatedId);

  return { controlId };
};
