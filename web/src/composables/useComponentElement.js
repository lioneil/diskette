import { computed } from 'vue';

/**
 * Reads the root element of a child component from its template ref, for a composable that needs the element and not the component instance.
 *
 * @param {import('vue').Ref<{ $el: HTMLElement } | null>} component - The template ref of the child component.
 * @returns {import('vue').ComputedRef<HTMLElement | undefined>} The component's root element, undefined until it mounts.
 */
export const useComponentElement = (component) => computed(() => component.value?.$el);
