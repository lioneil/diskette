import { computed } from 'vue';
import { useRoute } from 'vue-router';

/**
 * Which page the address shows: the Planning page for /planning and its ticket routes, the board for any other path.
 *
 * @returns {{ view: import('vue').ComputedRef<'board' | 'planning'> }} The view's name.
 */
export const useCurrentView = () => {
  const route = useRoute();
  /** @type {import('vue').ComputedRef<'board' | 'planning'>} */
  const view = computed(() => (/^\/planning(\/|$)/.test(route.path) ? 'planning' : 'board'));
  return { view };
};
