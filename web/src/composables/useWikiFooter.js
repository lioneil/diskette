import { computed } from 'vue';
import { useWikiFile } from '@/composables/useWikiFile.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

/**
 * The wiki's footer page, which shows under every page.
 *
 * @returns {{ footer: import('vue').ComputedRef<ReturnType<typeof useWikiFile>['page']['value']> }} The page, null when
 *   the wiki has none and until it has loaded.
 */
export const useWikiFooter = () => {
  const { pages } = useWikiPages();
  const file = useWikiFile(() => (pages.value.some((page) => page.path === 'footer') ? 'footer' : ''));
  const footer = computed(() => (file.state.value === 'deleted' ? null : file.page.value));
  return { footer };
};
