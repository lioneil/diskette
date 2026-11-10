import { computed } from 'vue';

/**
 * Names the variant class and the color attribute of a component that takes `color` and `variant`.
 *
 * @param {{ color: string, variant: string }} props - The component's props, spread from `makeColorProps` and `makeVariantProps`.
 * @param {string} name - The component's kebab-case name, the prefix of the variant class.
 * @returns {{ variantClass: import('vue').ComputedRef<string>, colorAttrs: import('vue').ComputedRef<{ 'data-color': string }> }} The class for the variant and the attributes that select the color.
 */
export const useVariant = (props, name) => {
  const variantClass = computed(() => `${name}-variant-${props.variant}`);
  const colorAttrs = computed(() => ({ 'data-color': props.color }));

  return { variantClass, colorAttrs };
};
