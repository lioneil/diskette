import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useBoardView } from '@/composables/useBoardView.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useFilterQuery } from '@/composables/useFilterQuery.js';
import { useTicketOf } from '@/composables/useTicketOf.js';

/**
 * Provides the open ticket the route names. Opening another replaces it and closing it returns to the page it opened
 * over, the board, the Planning page, the Tickets page or a wiki page. The address keeps its page number, and the board
 * also keeps its filters; the Planning and Tickets pages have no filters in it. On the wiki the path and the heading
 * anchor stay and the ticket is the whole query.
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
  const { ticketOf } = useTicketOf();
  const code = computed(() => ticketOf(route));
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
  const stay = (query) => router.push({ path: route.path, hash: route.hash, query });
  const open = (c) => (view.value === 'wiki' ? stay({ ticket: c }) : go(`${base()}/${encodeURIComponent(c)}`));
  const close = () => (view.value === 'wiki' ? stay({}) : go(base()));
  return { code, isOpen, open, close };
};
