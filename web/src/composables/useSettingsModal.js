import { computed } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

/**
 * Provides the Settings modal's open state. The same key closes it again; over another dialog it does nothing.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   address: import('vue').ComputedRef<string>,
 *   open: () => void,
 *   close: () => void,
 *   toggle: () => void,
 * }} Whether the modal is open, where the board is served (shown under This board), the function that opens it, the
 *   function that closes it, and the function that closes it when open and opens it when no dialog is.
 */
export const useSettingsModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'settings');
  const open = () => openOverlay('settings');
  const close = () => closeOverlay();
  // Where the board is served, shown under This board.
  const address = computed(() => window.location.origin);

  // The same key closes it again; over another dialog it does nothing.
  const toggle = () => {
    if (isOpen.value) close();
    else if (!active.value) open();
  };

  return { isOpen, address, open, close, toggle };
};
