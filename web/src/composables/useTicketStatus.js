/**
 * Provides the action that opens the ticket status menu, by opening the menu of the chip that shows it.
 *
 * @param {import('vue').Ref<{ open: () => void } | null>} chip - The template ref of the status chip.
 * @returns {{ open: () => void }} The function that opens the menu, which does nothing until the chip mounts.
 */
export const useTicketStatus = (chip) => ({ open: () => chip.value?.open() });
