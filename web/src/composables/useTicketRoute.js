import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useBoardView } from '@/composables/useBoardView.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useFilterQuery } from '@/composables/useFilterQuery.js';

// The route names the open ticket; opening another replaces it and closing it returns to the page it opened over,
// the board or the Planning page. The board keeps its filters in the address; the Planning page has none. This is
// the one place that reads the code from the route.
export const useTicketRoute = () => {
  const route = useRoute();
  const router = useRouter();
  const { view } = useCurrentView();
  const { DEFAULT_FILTERS, NONE } = useBoardView();
  const { pickFilterQuery } = useFilterQuery(Object.keys(DEFAULT_FILTERS), NONE);
  const code = computed(() => route.params.code || '');
  const isOpen = computed(() => code.value !== '');
  const base = () => (view.value === 'planning' ? '/planning' : '/board');
  const go = (path) =>
    router.push(view.value === 'planning' ? { path } : { path, query: pickFilterQuery(route.query) });
  const open = (c) => go(`${base()}/${encodeURIComponent(c)}`);
  const close = () => go(base());
  return { code, isOpen, open, close };
};
