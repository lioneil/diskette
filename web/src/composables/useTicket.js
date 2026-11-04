import { ref } from 'vue';
import { getTicket } from '@/api/tickets.js';

/**
 * Provides one ticket in full. A load that finishes after a newer one began is dropped, so following a link quickly
 * never shows the earlier ticket.
 *
 * @returns {{
 *   ticket: import('vue').Ref<import('@/api/tickets.js').Detail | null>,
 *   isNotFound: import('vue').Ref<boolean>,
 *   error: import('vue').Ref<import('@/api/client.js').ApiError | null>,
 *   load: (code: string) => Promise<void>,
 * }} The ticket (null until it loads), whether the server has no such ticket, the error a load ended with when it was
 *   not a 404, and the function that loads a ticket by its code.
 */
export const useTicket = () => {
  /** @type {import('vue').Ref<import('@/api/tickets.js').Detail | null>} */
  const ticket = ref(null);
  const isNotFound = ref(false);
  /** @type {import('vue').Ref<import('@/api/client.js').ApiError | null>} */
  const error = ref(null);
  let turn = 0;

  const load = async (code) => {
    const mine = ++turn;
    isNotFound.value = false;
    error.value = null;
    try {
      const t = await getTicket(code);
      if (mine !== turn) return;
      ticket.value = t;
    } catch (e) {
      if (mine !== turn) return;
      // A refetch of the ticket on screen that fails for any reason but 404 keeps what is shown.
      if (e.status !== 404 && ticket.value?.code === code) return;
      ticket.value = null;
      if (e.status === 404) isNotFound.value = true;
      else error.value = e;
    }
  };

  return { ticket, isNotFound, error, load };
};
