import { computed } from 'vue';

// What a ticket's field chips and the line of dates under them derive from the ticket. ticket returns the ticket
// on show. stamps are the dates the line names, each { label, iso }, in the order they read.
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
