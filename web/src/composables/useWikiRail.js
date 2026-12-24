import { computed } from 'vue';
import { useWikiFile } from '@/composables/useWikiFile.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

/**
 * What the rail shows above and in place of the tree: the wiki's sidebar page, and whether the list is still loading.
 *
 * @returns {{
 *   sidebar: import('vue').ComputedRef<ReturnType<typeof useWikiFile>['page']['value']>,
 *   isLoading: import('vue').ComputedRef<boolean>,
 * }} The sidebar page, null when the wiki has none and until it has loaded, and whether the list of pages is loading.
 */
export const useWikiRail = () => {
  const { pages, state } = useWikiPages();
  const file = useWikiFile(() => (pages.value.some((page) => page.path === 'sidebar') ? 'sidebar' : ''));
  const sidebar = computed(() => (file.state.value === 'deleted' ? null : file.page.value));
  const isLoading = computed(() => state.value === 'loading');
  return { sidebar, isLoading };
};
