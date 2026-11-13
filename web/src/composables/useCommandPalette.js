import { computed, ref } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// The palette's open state and its query. Empty, it lists recent tickets; a leading > lists commands.
const query = ref('');

/**
 * Provides the palette's open state and its query. Empty, it lists recent tickets; a leading > lists commands.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   query: import('vue').Ref<string>,
 *   open: (prefill?: string) => void,
 *   close: () => void,
 *   toggle: (prefill?: string) => void,
 *   openTicket: (code: string) => void,
 * }} Whether the palette is open, the query, the function that opens it with the query set to `prefill` (empty when
 *   omitted), the function that closes it, the keyboard's way in (the same key closes it, a prefilled key replaces
 *   the query, and over another dialog it does nothing), and the function that closes the palette and opens a ticket
 *   over the page the palette is used on.
 */
export const useCommandPalette = () => {
  const { open: openRoute } = useTicketRoute();
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'palette');

  const open = (prefill = '') => {
    query.value = prefill;
    openOverlay('palette');
  };

  const close = () => closeOverlay();

  // The keyboard's way in: the same key closes it, a prefilled key replaces the query, and over
  // another dialog it does nothing.
  const toggle = (prefill = '') => {
    if (isOpen.value) {
      if (prefill) query.value = prefill;
      else close();
    } else if (!active.value) open(prefill);
  };

  const openTicket = (code) => {
    closeOverlay({ restore: false });
    openRoute(code);
  };

  return { isOpen, query, open, close, toggle, openTicket };
};
