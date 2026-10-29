import { computed } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

export function useSettingsModal() {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'settings');
  const open = () => openOverlay('settings');
  const close = () => closeOverlay();
  // Where the board is served, shown under This board.
  const address = computed(() => window.location.origin);

  // The same key closes it again; over another dialog it does nothing.
  function toggle() {
    if (isOpen.value) close();
    else if (!active.value) open();
  }

  return { isOpen, address, open, close, toggle };
}
