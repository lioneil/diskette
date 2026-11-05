import { computed, useAttrs } from 'vue';

/**
 * Splits the attributes a consumer passes into the ones for a component's root and the ones for the element inside it.
 *
 * @returns {{
 *   rootAttrs: import('vue').ComputedRef<{ class: unknown, style: import('vue').StyleValue }>,
 *   elementAttrs: import('vue').ComputedRef<Record<string, unknown>>,
 * }} The `class` and `style` for the root, and every other attribute for the element that takes them.
 */
export const useSplitAttrs = () => {
  const attrs = useAttrs();
  const rootAttrs = computed(() => ({
    class: attrs.class,
    style: /** @type {import('vue').StyleValue} */ (attrs.style),
  }));
  const elementAttrs = computed(() =>
    Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'class' && name !== 'style')),
  );

  return { rootAttrs, elementAttrs };
};
