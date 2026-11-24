import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

// A whole number of 1 or more is a page; anything else reads as page 1.
const readPage = (value) => (typeof value === 'string' && /^[1-9]\d*$/.test(value) ? Number(value) : 1);

/**
 * Keeps a table's page number in the address as `?page=N`, replacing the history entry and leaving the other query keys
 * alone. Page 1 has no key, and a key that reads as page 1 is removed. The page returns to 1 when any of the given
 * values changes.
 *
 * @param {(import('vue').Ref<unknown> | object)[]} resetOn - The refs and reactive objects whose change returns the page
 *   to 1; an object is watched deep.
 * @returns {import('vue').WritableComputedRef<number>} The page, 1 or more; setting it writes the address.
 */
export const usePageUrl = (resetOn) => {
  const route = useRoute();
  const router = useRouter();

  const write = (n) => {
    const rest = Object.fromEntries(Object.entries(route.query).filter(([key]) => key !== 'page'));
    const query = n > 1 ? { ...rest, page: String(n) } : rest;
    if (String(route.query.page ?? '') === String(query.page ?? '')) return;
    router.replace({ path: route.path, query });
  };

  const dropBadPage = (value) => {
    if (value !== undefined && readPage(value) === 1) write(1);
  };
  watch(() => route.query.page, dropBadPage, { immediate: true });
  watch(resetOn, () => write(1), { deep: true });

  return computed({
    get: () => readPage(route.query.page),
    set: write,
  });
};
