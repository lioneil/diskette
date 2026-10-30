import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useBoardView } from '@/composables/useBoardView.js';
import { useFilterQuery } from '@/composables/useFilterQuery.js';

// The route names the open ticket; opening another replaces it and closing it returns to the board. Both keep
// the board's filters in the address. This is the one place that reads the code from the route.
export function useTicketRoute() {
  const route = useRoute();
  const router = useRouter();
  const { DEFAULT_FILTERS, NONE } = useBoardView();
  const { pickFilterQuery } = useFilterQuery(Object.keys(DEFAULT_FILTERS), NONE);
  const code = computed(() => route.params.code || '');
  const isOpen = computed(() => code.value !== '');
  const go = (path) => router.push({ path, query: pickFilterQuery(route.query) });
  const open = (c) => go(`/board/${encodeURIComponent(c)}`);
  const close = () => go('/board');
  return { code, isOpen, open, close };
}
