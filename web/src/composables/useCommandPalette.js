import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useOverlay } from '@/composables/useOverlay.js';

// The palette's open state and its query. Empty, it lists recent tickets; a leading > lists commands.
const query = ref('');

export const useCommandPalette = () => {
  const router = useRouter();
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
    router.push(`/board/${encodeURIComponent(code)}`);
  };

  return { isOpen, query, open, close, toggle, openTicket };
};
