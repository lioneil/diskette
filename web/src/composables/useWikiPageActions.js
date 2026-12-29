import { computed, toValue } from 'vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconPanelBottom from '@/components/icons/IconPanelBottom.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiWrites } from '@/composables/useWikiWrites.js';

const ITEMS = [
  { key: 'copy-link', label: 'Copy link', icon: IconLink },
  { key: 'copy-path', label: 'Copy file path', icon: IconCopy },
  { separator: true },
  { key: 'sidebar', label: 'Edit sidebar', icon: IconPanelLeft },
  { key: 'footer', label: 'Edit footer', icon: IconPanelBottom },
];
const DELETE = [{ separator: true }, { key: 'delete', label: 'Delete page', icon: IconTrash2, danger: true }];

/**
 * The actions of the open wiki page: editing it, and the items of its More actions menu. The home page cannot be
 * deleted.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} path - The open page's path.
 * @returns {{
 *   items: import('vue').ComputedRef<object[]>,
 *   editPage: () => Promise<void>,
 *   pick: (key: string) => void,
 * }} The menu's items, the function that opens the editor on the page, and the handler for a picked item.
 */
export const useWikiPageActions = (path) => {
  const { routeFor } = useWikiPages();
  const { copy, copyPath } = useClipboard();
  const { edit } = useWikiEditing();
  const { remove } = useWikiWrites();

  const items = computed(() => (toValue(path) === 'home' ? ITEMS : [...ITEMS, ...DELETE]));
  const editPage = () => edit(toValue(path));

  const actions = {
    'copy-link': () => copy(`${window.location.origin}${routeFor(toValue(path))}`, 'Link copied'),
    'copy-path': () => copyPath(`docs/wiki/${toValue(path)}.md`),
    sidebar: () => edit('sidebar'),
    footer: () => edit('footer'),
    delete: () => remove(toValue(path)),
  };
  const pick = (key) => actions[key]();

  return { items, editPage, pick };
};
