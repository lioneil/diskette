import { computed } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';

/**
 * Provides the About modal's open state.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   open: () => Promise<void>,
 *   close: () => void,
 * }} Whether the modal is open, the function that opens it and fetches the project's description
 *   again, and the function that closes it.
 */
export const useAboutModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const { loadMeta } = useMeta();
  const isOpen = computed(() => active.value === 'about');
  const open = async () => {
    openOverlay('about');
    try {
      // A board left open for days learns of a newer release here.
      await loadMeta(true);
    } catch {
      // The modal keeps showing the description loaded before.
    }
  };
  return { isOpen, open, close: () => closeOverlay() };
};
