import { onBeforeUnmount, onMounted } from 'vue';
import { useTickets } from '@/composables/useTickets.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * Marks the Tickets page open while its component is mounted and loads the tickets when it mounts. The archived list
 * follows live events only while the page is open.
 */
export const useTicketsPage = () => {
  const { reload } = useTickets();
  const { isOpen } = useTicketsView();
  onMounted(() => {
    isOpen.value = true;
    reload();
  });
  onBeforeUnmount(() => {
    isOpen.value = false;
  });
};
