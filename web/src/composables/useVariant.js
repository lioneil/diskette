import { computed } from 'vue';

/**
 * Names the variant class and the type attribute of a component that takes `type` and `variant`.
 *
 * @param {{ type: string, variant: string }} props - The component's props, spread from `makeTypeProps` and `makeVariantProps`.
 * @param {string} name - The component's kebab-case name, the prefix of the variant class.
 * @returns {{ variantClass: import('vue').ComputedRef<string>, typeAttrs: import('vue').ComputedRef<{ 'data-type': string }> }} The class for the variant and the attributes that select the type.
 */
export const useVariant = (props, name) => {
  const variantClass = computed(() => `${name}-variant-${props.variant}`);
  const typeAttrs = computed(() => ({ 'data-type': props.type }));

  return { variantClass, typeAttrs };
};
