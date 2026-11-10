import { useComponentElement } from '@/composables/useComponentElement.js';

/**
 * Provides the action that opens a field chip's menu or popover, by pressing the chip's own trigger.
 *
 * @param {import('vue').Ref<{ $el: HTMLElement } | null>} trigger - The template ref of the chip's trigger button.
 * @returns {{ open: () => void }} The function that presses the trigger, which does nothing when the chip has none.
 */
export const useFieldChip = (trigger) => {
  const element = useComponentElement(trigger);
  return { open: () => element.value?.click() };
};
