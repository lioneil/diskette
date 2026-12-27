import { computed } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

/**
 * Provides the About modal's open state.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   open: () => void,
 *   close: () => void,
 * }} Whether the modal is open, the function that opens it and the function that closes it.
 */
export const useAboutModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'about');
  const open = () => openOverlay('about');
  return { isOpen, open, close: () => closeOverlay() };
};
