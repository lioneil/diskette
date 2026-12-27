import { computed, shallowRef } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

// What the latest opening asked for. It is a new object each time, so asking for the same category again counts.
const asked = shallowRef(/** @type {{ category?: string }} */ ({}));

/**
 * Provides the Settings modal: its open state and what the latest opening asked for. The same key closes it again; over
 * another dialog it does nothing.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   asked: import('vue').ShallowRef<{ category?: string }>,
 *   open: (category?: string) => void,
 *   close: () => void,
 *   toggle: () => void,
 * }} Whether the modal is open, what the latest opening asked for, the function that opens it (on the named category,
 *   else on the first), the function that closes it, and the function that closes it when open and opens it when no
 *   dialog is.
 */
export const useSettingsModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'settings');
  const open = (category) => {
    asked.value = { category };
    openOverlay('settings');
  };
  const close = () => closeOverlay();

  // The same key closes it again; over another dialog it does nothing.
  const toggle = () => {
    if (isOpen.value) close();
    else if (!active.value) open();
  };

  return { isOpen, asked, open, close, toggle };
};
