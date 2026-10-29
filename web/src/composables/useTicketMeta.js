import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';

// What a ticket's field grid derives from the ticket. ticket returns the ticket on show.
export function useTicketMeta(ticket) {
  const { tickets } = useBoard();

  const prio = computed(() => ticket().priority?.toLowerCase());
  const parent = computed(() => tickets.value.find((t) => t.code === ticket().parent));
  const stamps = computed(() =>
    [
      ['Created', ticket().created],
      ['Updated', ticket().updated],
      ['Resolved', ticket().resolved],
    ].filter(([, iso]) => iso),
  );

  return { prio, parent, stamps };
}
