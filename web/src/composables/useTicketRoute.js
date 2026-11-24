import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useBoardView } from '@/composables/useBoardView.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useFilterQuery } from '@/composables/useFilterQuery.js';

/**
 * Provides the open ticket the route names. Opening another replaces it and closing it returns to the page it opened
 * over, the board, the Planning page or the Tickets page. The address keeps its page number, and the board also keeps
 * its filters; the other pages have no filters in it. This is the one place that reads the code from the route.
 *
 * @returns {{
 *   code: import('vue').ComputedRef<string>,
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   open: (c: string) => ReturnType<import('vue-router').Router['push']>,
 *   close: () => ReturnType<import('vue-router').Router['push']>,
 * }} The code of the open ticket (empty when none is open), whether a ticket is open, the function that opens a ticket
 *   by its code, and the function that closes the open one.
 */
export const useTicketRoute = () => {
  const route = useRoute();
  const router = useRouter();
  const { view } = useCurrentView();
  const { DEFAULT_FILTERS, NONE } = useBoardView();
  const { pickFilterQuery } = useFilterQuery(Object.keys(DEFAULT_FILTERS), NONE);
  // The routes /board/:code?, /planning/:code? and /tickets/:code? never repeat the parameter.
  const code = computed(() => /** @type {string} */ (route.params.code) || '');
  const isOpen = computed(() => code.value !== '');
  const bases = { planning: '/planning', tickets: '/tickets', board: '/board' };
  const base = () => bases[view.value];
  const go = (path) =>
    router.push({
      path,
      query: {
        ...(view.value === 'board' ? pickFilterQuery(route.query) : {}),
        ...(route.query.page ? { page: route.query.page } : {}),
      },
    });
  const open = (c) => go(`${base()}/${encodeURIComponent(c)}`);
  const close = () => go(base());
  return { code, isOpen, open, close };
};
