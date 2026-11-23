import { computed } from 'vue';
import { useRoute } from 'vue-router';

/**
 * Which page the address shows: the Planning page for /planning and its ticket routes, the Tickets page for /tickets
 * and its ticket routes, the board for any other path.
 *
 * @returns {{ view: import('vue').ComputedRef<'board' | 'planning' | 'tickets'> }} The view's name.
 */
export const useCurrentView = () => {
  const route = useRoute();
  /** @type {import('vue').ComputedRef<'board' | 'planning' | 'tickets'>} */
  const view = computed(() => {
    if (/^\/planning(\/|$)/.test(route.path)) return 'planning';
    if (/^\/tickets(\/|$)/.test(route.path)) return 'tickets';
    return 'board';
  });
  return { view };
};
