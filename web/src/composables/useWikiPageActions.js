import { computed, toValue } from 'vue';
import IconPanelBottom from '@/components/icons/IconPanelBottom.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPageCopy } from '@/composables/useWikiPageCopy.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiWrites } from '@/composables/useWikiWrites.js';

const PARTS = [
  { separator: true },
  { key: 'sidebar', label: 'Edit sidebar', icon: IconPanelLeft },
  { key: 'footer', label: 'Edit footer', icon: IconPanelBottom },
];
const DELETE = [{ separator: true }, { key: 'delete', label: 'Delete page', icon: IconTrash2, danger: true }];

/**
 * The actions of the open wiki page: editing it, and the items of its More actions menu. A reserved page, which is the
 * home page, the sidebar or the footer, cannot be deleted.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} path - The open page's path.
 * @returns {{
 *   items: import('vue').ComputedRef<object[]>,
 *   editPage: () => Promise<void>,
 *   pick: (key: string) => void,
 * }} The menu's items, the function that opens the editor on the page, and the handler for a picked item.
 */
export const useWikiPageActions = (path) => {
  const { pages } = useWikiPages();
  const copying = useWikiPageCopy();
  const { edit } = useWikiEditing();
  const { remove } = useWikiWrites();

  const isReserved = computed(() => !!pages.value.find((page) => page.path === toValue(path))?.reserved);
  const items = computed(() => [...copying.items, ...PARTS, ...(isReserved.value ? [] : DELETE)]);
  const editPage = () => edit(toValue(path));

  const actions = {
    'copy-link': () => copying.actions['copy-link'](toValue(path)),
    'copy-path': () => copying.actions['copy-path'](toValue(path)),
    sidebar: () => edit('sidebar'),
    footer: () => edit('footer'),
    delete: () => remove(toValue(path)),
  };
  const pick = (key) => actions[key]();

  return { items, editPage, pick };
};
