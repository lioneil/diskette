import { computed, onMounted, ref } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets page's load and its state. It loads the board's tickets when its component mounts, and again on reload.
 * The state is error when the load failed and no ticket is loaded, loading until the first load settles (a return
 * visit with tickets loaded starts settled), empty when no ticket is listed and the archived list, when loaded, is
 * empty too, and ready otherwise.
 *
 * @returns {{
 *   state: import('vue').ComputedRef<'loading' | 'error' | 'empty' | 'ready'>,
 *   reload: () => Promise<void>,
 * }} The page's state and a call that loads it again.
 */
export const useTickets = () => {
  const { load, error, tickets } = useBoard();
  const { hasAny } = useTicketsView();
  const settled = ref(tickets.value.length > 0);

  const reload = async () => {
    await load();
    settled.value = true;
  };

  const state = computed(() => {
    if (error.value && tickets.value.length === 0) return 'error';
    if (!settled.value) return 'loading';
    return hasAny.value ? 'ready' : 'empty';
  });

  onMounted(reload);
  return { state, reload };
};
