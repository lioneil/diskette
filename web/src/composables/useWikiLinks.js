import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

/**
 * What the links in a wiki page's Markdown are resolved against.
 *
 * @returns {{
 *   root: import('vue').ComputedRef<string>,
 *   paths: import('vue').ComputedRef<string[] | null>,
 * }} The tickets root (empty until a ticket has loaded) and the paths of the wiki's pages, null until the list has
 *   loaded, since a link to a page would otherwise read as missing.
 */
export const useWikiLinks = () => {
  const { tickets } = useBoard();
  const { pages, state } = useWikiPages();
  // A ticket file's path is the root, then its column folder, its own folder and its file name.
  const root = computed(() => tickets.value[0]?.path.split('/').slice(0, -3).join('/') ?? '');
  const paths = computed(() =>
    state.value === 'ready' || state.value === 'empty' ? pages.value.map((page) => page.path) : null,
  );
  return { root, paths };
};
