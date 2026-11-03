import { ref } from 'vue';
import { getTicket } from '@/api/tickets.js';

// One ticket in full. A load that finishes after a newer one began is dropped, so following a link
// quickly never shows the earlier ticket.
export const useTicket = () => {
  const ticket = ref(null);
  const isNotFound = ref(false);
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
