import { computed } from 'vue';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';

/**
 * Provides the Settings modal's open state. The same key closes it again; over another dialog it does nothing.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   address: import('vue').ComputedRef<string>,
 *   keys: import('vue').ComputedRef<string>,
 *   open: () => void,
 *   close: () => void,
 *   toggle: () => void,
 * }} Whether the modal is open, where the board is served (shown under This board), the project's keys after the noun key (the default marked
 *   "(default)" when there are several, empty before the project loads), the function that opens it, the
 *   function that closes it, and the function that closes it when open and opens it when no dialog is.
 */
export const useSettingsModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const { meta } = useMeta();
  const { listed } = useFormat();
  const isOpen = computed(() => active.value === 'settings');
  const open = () => openOverlay('settings');
  const close = () => closeOverlay();
  // Where the board is served, shown under This board.
  const address = computed(() => window.location.origin);

  // The project's keys, with "(default)" after the default one when there are several.
  const keys = computed(() => {
    const all = meta.value?.keys?.length ? meta.value.keys : [meta.value?.key].filter(Boolean);
    return listed(
      all.map((k) => (all.length > 1 && k === meta.value?.key ? `${k} (default)` : k)),
      'key',
    );
  });

  // The same key closes it again; over another dialog it does nothing.
  const toggle = () => {
    if (isOpen.value) close();
    else if (!active.value) open();
  };

  return { isOpen, address, keys, open, close, toggle };
};
