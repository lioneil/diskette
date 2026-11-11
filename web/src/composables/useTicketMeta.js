import { computed } from 'vue';

/**
 * Provides what a ticket's field chips and the card's date rows derive from the ticket.
 *
 * @param {() => import('@/api/tickets.js').Ticket} ticket - Returns the ticket on show.
 * @returns {{
 *   prio: import('vue').ComputedRef<string | undefined>,
 *   stamps: import('vue').ComputedRef<Array<{ label: string, iso: string }>>,
 * }} The lowercased priority, and the dates the card's rows show, each with its label and ISO text, in the order they read
 *   (Opened, Updated, Resolved) and only those the ticket has.
 */
export const useTicketMeta = (ticket) => {
  const prio = computed(() => ticket().priority?.toLowerCase());
  const stamps = computed(() =>
    [
      { label: 'Opened', iso: ticket().created },
      { label: 'Updated', iso: ticket().updated },
      { label: 'Resolved', iso: ticket().resolved },
    ].filter((s) => s.iso),
  );

  return { prio, stamps };
};
