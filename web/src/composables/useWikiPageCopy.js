import IconCopy from '@/components/icons/IconCopy.vue';
import IconLink from '@/components/icons/IconLink.vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

const ITEMS = [
  { key: 'copy-link', label: 'Copy link', icon: IconLink },
  { key: 'copy-path', label: 'Copy file path', icon: IconCopy },
];

/**
 * The two ways to copy where a wiki page is, as menu items.
 *
 * @returns {{
 *   items: typeof ITEMS,
 *   actions: { 'copy-link': (path: string) => void, 'copy-path': (path: string) => void },
 * }} The menu items, and what each one does with a page's path.
 */
export const useWikiPageCopy = () => {
  const { routeFor } = useWikiPages();
  const { copy, copyPath } = useClipboard();
  const actions = {
    'copy-link': (path) => copy(`${window.location.origin}${routeFor(path)}`, 'Link copied'),
    'copy-path': (path) => copyPath(`docs/wiki/${path}.md`),
  };

  return { items: ITEMS, actions };
};
