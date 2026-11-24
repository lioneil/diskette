import { watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useBoardView } from '@/composables/useBoardView.js';
import { useFilterQuery } from '@/composables/useFilterQuery.js';

const SPRINT_KEY = /^sprint\[\d+\]$/;

/**
 * Keeps the board's filters and the address in step. A filter query in the address sets the filters; a change to a
 * filter rewrites the query without a history entry; an address with no filter query is filled from the remembered
 * filters. An address from before the board lost its Sprint filter is replaced by one without its `sprint` keys.
 */
export const useFilterUrl = () => {
  const route = useRoute();
  const router = useRouter();
  const { filters, DEFAULT_FILTERS, NONE } = useBoardView();
  const keys = Object.keys(DEFAULT_FILTERS);
  const { buildQuery, parseFilters, pickFilterQuery } = useFilterQuery(keys, NONE);

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const snapshot = () => Object.fromEntries(keys.map((k) => [k, [...filters[k]]]));

  // Replaces the address's filter keys with those for the filters, leaving any other query alone.
  const writeAddress = () => {
    const wanted = buildQuery(filters);
    if (same(wanted, pickFilterQuery(route.query))) return;
    const rest = Object.fromEntries(Object.entries(route.query).filter(([k]) => !(k in pickFilterQuery(route.query))));
    router.replace({ path: route.path, query: { ...rest, ...wanted } });
  };

  watch(
    () => route.query,
    (query) => {
      if (!route.path.startsWith('/board')) return;
      const kept = Object.entries(query).filter(([name]) => !SPRINT_KEY.test(name));
      if (kept.length !== Object.keys(query).length) {
        router.replace({ path: route.path, query: Object.fromEntries(kept) });
        return;
      }
      if (Object.keys(pickFilterQuery(query)).length === 0) {
        writeAddress();
        return;
      }
      const parsed = parseFilters(query);
      if (same(parsed, snapshot())) return;
      for (const k of keys) filters[k] = parsed[k];
    },
    { immediate: true },
  );

  watch(filters, writeAddress, { deep: true });
};
