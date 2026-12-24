import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useTicketOf } from '@/composables/useTicketOf.js';

/**
 * Which page the address shows: the Planning page for /planning and its ticket routes, the Tickets page for /tickets
 * and its ticket routes, the wiki for /wiki and its pages, the board for any other path.
 *
 * @returns {{ view: import('vue').ComputedRef<'board' | 'planning' | 'tickets' | 'wiki'> }} The view's name.
 */
export const useCurrentView = () => {
  const route = useRoute();
  const { isWiki } = useTicketOf();
  /** @type {import('vue').ComputedRef<'board' | 'planning' | 'tickets' | 'wiki'>} */
  const view = computed(() => {
    if (/^\/planning(\/|$)/.test(route.path)) return 'planning';
    if (/^\/tickets(\/|$)/.test(route.path)) return 'tickets';
    if (isWiki(route)) return 'wiki';
    return 'board';
  });
  return { view };
};
