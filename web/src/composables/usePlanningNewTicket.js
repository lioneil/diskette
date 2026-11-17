import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

/**
 * The ways the Planning page opens the New ticket modal: as New epic with the type fixed to epic, and for a sprint or
 * the Backlog with the sprint fixed.
 *
 * @returns {{ newEpic: () => void, newTicketIn: (sprint: string) => void }} The function that opens New epic, and the
 *   function that opens New ticket with the sprint fixed to the given sprint code ('' is the Backlog).
 */
export const usePlanningNewTicket = () => {
  const { open } = useNewTicketModal();

  const newEpic = () => open('', { type: 'epic' });
  const newTicketIn = (sprint) => open('', { sprint });

  return { newEpic, newTicketIn };
};
