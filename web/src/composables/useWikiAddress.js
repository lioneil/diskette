import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useWikiPages } from '@/composables/useWikiPages.js';

/**
 * The page that the address under /wiki opens.
 *
 * @returns {{ current: import('vue').ComputedRef<string> }} The path of the page, empty while the list loads and when
 *   the address names no page.
 */
export const useWikiAddress = () => {
  const route = useRoute();
  const { resolve } = useWikiPages();
  // The route gives the segments of the path as a list, and nothing for the wiki's own address.
  const current = computed(() => resolve([route.params.path].flat().filter(Boolean).join('/')));
  return { current };
};
