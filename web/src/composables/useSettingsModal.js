import { computed } from 'vue';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';

/**
 * Provides the Settings modal: its open state, where the board is served and the line naming the project's keys. The
 * same key closes it again; over another dialog it does nothing.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   address: import('vue').ComputedRef<string>,
 *   keysLine: import('vue').ComputedRef<string>,
 *   open: () => void,
 *   close: () => void,
 *   toggle: () => void,
 * }} Whether the modal is open, where the board is served (shown under This board), the project's keys as a phrase
 *   (the default marked "(default)" when there are several, empty before the project loads), the function that opens
 *   it, the function that closes it, and the function that closes it when open and opens it when no dialog is.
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

  // A single key needs no default marker: there is no other key to tell it from.
  const keysLine = computed(() => {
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

  return { isOpen, address, keysLine, open, close, toggle };
};
