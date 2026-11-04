import { computed } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

/**
 * Provides the Keyboard shortcuts modal's open state.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   open: () => void,
 *   close: () => void,
 * }} Whether the modal is open, the function that opens it, and the function that closes it.
 */
export const useShortcutsModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'shortcuts');
  return { isOpen, open: () => openOverlay('shortcuts'), close: () => closeOverlay() };
};
