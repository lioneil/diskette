import { computed, ref } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

const { load, error, tickets } = useBoard();
const { hasAny } = useTicketsView();

// Whether the page's first load has settled; tickets the board already holds count as settled.
const isSettled = ref(false);

/** Loads the board's tickets, and marks the page's first load settled. */
const reload = async () => {
  await load();
  isSettled.value = true;
};

const state = computed(() => {
  if (error.value && !hasAny.value) return 'error';
  if (!isSettled.value && tickets.value.length === 0) return 'loading';
  return hasAny.value ? 'ready' : 'empty';
});

// The menus can narrow something only while tickets are listed or on their way.
const canFilter = computed(() => state.value !== 'empty' && state.value !== 'error');

/**
 * The Tickets page's state and its load. The state is error when the load failed and no ticket is listed, loading
 * until the first load settles (a visit with tickets already loaded starts settled), empty when no ticket is listed,
 * and ready otherwise. The page calls `reload` when it mounts; every component of the page reads the same state.
 *
 * @returns {{
 *   state: import('vue').ComputedRef<'loading' | 'error' | 'empty' | 'ready'>,
 *   canFilter: import('vue').ComputedRef<boolean>,
 *   reload: () => Promise<void>,
 * }} The page's state, whether the filter menus can be used (false while no ticket is listed or the load failed), and
 *   a call that loads the page again.
 */
export const useTickets = () => ({ state, canFilter, reload });
