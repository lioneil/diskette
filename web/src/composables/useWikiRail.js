import { computed } from 'vue';
import { useWikiFile } from '@/composables/useWikiFile.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

/**
 * The wiki's sidebar page, which the rail shows above the tree.
 *
 * @returns {{ sidebar: import('vue').ComputedRef<ReturnType<typeof useWikiFile>['page']['value']> }} The page, null
 *   when the wiki has none and until it has loaded.
 */
export const useWikiRail = () => {
  const { pages } = useWikiPages();
  const file = useWikiFile(() => (pages.value.some((page) => page.path === 'sidebar') ? 'sidebar' : ''));
  const sidebar = computed(() => (file.state.value === 'deleted' ? null : file.page.value));
  return { sidebar };
};
