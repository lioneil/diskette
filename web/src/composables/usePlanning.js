import { computed, onMounted, ref } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprints } from '@/composables/useSprints.js';

/**
 * The Planning page's load and its state. It loads the board's tickets and the sprints when its component mounts, and
 * again on reload. The state is loading until both have arrived (a return visit with the sprints already loaded skips
 * it), error when no sprint was ever loaded and a load failed or the board has no tickets because their load failed,
 * empty when the project has no sprint, and ready otherwise. A failed reload of a page that has loaded leaves it as it
 * is.
 *
 * @returns {{
 *   state: import('vue').ComputedRef<'loading' | 'error' | 'empty' | 'ready'>,
 *   reload: () => Promise<void>,
 * }} The page's state and a call that loads it again.
 */
export const usePlanning = () => {
  const { load, error: ticketError, tickets } = useBoard();
  const { loadSprints, isLoaded, error: sprintError } = useSprints();
  const { hasSprints } = usePlanningGroups();
  const settled = ref(isLoaded.value);

  const reload = async () => {
    await Promise.all([load(), loadSprints()]);
    settled.value = true;
  };

  const state = computed(() => {
    if ((!isLoaded.value && sprintError.value) || (ticketError.value && tickets.value.length === 0)) return 'error';
    if (!settled.value) return 'loading';
    return hasSprints.value ? 'ready' : 'empty';
  });

  onMounted(reload);
  return { state, reload };
};
