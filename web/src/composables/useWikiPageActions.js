import { toValue } from 'vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconPanelBottom from '@/components/icons/IconPanelBottom.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

const ITEMS = [
  { key: 'copy-link', label: 'Copy link', icon: IconLink },
  { key: 'copy-path', label: 'Copy file path', icon: IconCopy },
  { separator: true },
  { key: 'sidebar', label: 'Edit sidebar', icon: IconPanelLeft },
  { key: 'footer', label: 'Edit footer', icon: IconPanelBottom },
];

/**
 * The actions of the open wiki page: editing it, and the items of its More actions menu.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} path - The open page's path.
 * @returns {{
 *   items: object[],
 *   editPage: () => Promise<void>,
 *   pick: (key: string) => void,
 * }} The menu's items, the function that opens the editor on the page, and the handler for a picked item.
 */
export const useWikiPageActions = (path) => {
  const { routeFor } = useWikiPages();
  const { copy, copyPath } = useClipboard();
  const { edit } = useWikiEditing();

  const editPage = () => edit(toValue(path));

  const actions = {
    'copy-link': () => copy(`${window.location.origin}${routeFor(toValue(path))}`, 'Link copied'),
    'copy-path': () => copyPath(`docs/wiki/${toValue(path)}.md`),
    sidebar: () => edit('sidebar'),
    footer: () => edit('footer'),
  };
  const pick = (key) => actions[key]();

  return { items: ITEMS, editPage, pick };
};
