import { computed } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

export const useShortcutsModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'shortcuts');
  return { isOpen, open: () => openOverlay('shortcuts'), close: () => closeOverlay() };
};
