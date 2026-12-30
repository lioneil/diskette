import { computed, onScopeDispose, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import IconPencil from '@/components/icons/IconPencil.vue';
import IconPencilLine from '@/components/icons/IconPencilLine.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPageCopy } from '@/composables/useWikiPageCopy.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiPagesSheetState } from '@/composables/useWikiPagesSheetState.js';
import { useWikiRename } from '@/composables/useWikiRename.js';
import { useWikiWrites } from '@/composables/useWikiWrites.js';

const EDIT = { key: 'edit', label: 'Edit', icon: IconPencil };
const RENAME = { key: 'rename', label: 'Rename', icon: IconPencilLine };
const DELETE = [{ separator: true }, { key: 'delete', label: 'Delete', icon: IconTrash2, danger: true }];

// One menu serves every row: the component that holds it registers its ref, and a row opens it for its page.
const registered = shallowRef(null);
const current = ref({ path: '', name: '' });

/**
 * The one menu of a row of the page tree, opened by a right click, the Menu key or Shift+F10: Copy link and Copy file
 * path, with Edit, Rename and Delete around them for a viewer who can write. A reserved page has no Rename and no
 * Delete.
 *
 * @param {import('vue').Ref<{
 *   show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>,
 *   open: boolean,
 * } | null> | null} [menu] - The ref of the `DropMenu`, given by the component that holds the menu so rows can open it.
 * @returns {{
 *   items: import('vue').ComputedRef<object[]>,
 *   current: import('vue').Ref<{ path: string, name: string }>,
 *   pick: (key: string) => void,
 *   menuFor: (path: string, name: string) => { show: (el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void },
 *   isOpenFor: (path: string) => boolean,
 * }} The menu's items, the page the menu is for, the handler for a picked key, the way a row opens the menu for its
 *   page, and whether the menu is open for a page.
 */
export const useWikiPageMenu = (menu = null) => {
  const router = useRouter();
  const { pages, routeFor } = useWikiPages();
  const { current: shown } = useWikiAddress();
  const { canWrite } = useMeta();
  const copying = useWikiPageCopy();
  const { edit } = useWikiEditing();
  const { remove } = useWikiWrites();
  const { closeSheet } = useWikiPagesSheetState();
  const { open: rename } = useWikiRename();

  const items = computed(() => {
    if (!canWrite.value) return copying.items;
    const isReserved = !!pages.value.find((page) => page.path === current.value.path)?.reserved;
    return [EDIT, ...(isReserved ? [] : [RENAME]), ...copying.items, ...(isReserved ? [] : DELETE)];
  });

  // The editor takes the text's place on the page's own address, so another page is gone to first. A move that is
  // refused, as when an unsaved edit is kept, opens nothing.
  const editRow = async (path) => {
    closeSheet();
    if (shown.value !== path) await router.push(routeFor(path));
    if (shown.value === path) await edit(path);
  };

  const actions = {
    edit: editRow,
    ...copying.actions,
    rename: (path) => {
      // On a phone the dialog returns the focus to the Pages button, since the row goes with the sheet.
      closeSheet({ restoreFocus: true });
      return rename(path);
    },
    delete: (path) => {
      // On a phone the question returns the focus to the Pages button, since the row goes with the sheet.
      closeSheet({ restoreFocus: true });
      return remove(path);
    },
  };
  const pick = (key) => actions[key](current.value.path);

  const menuFor = (path, name) => ({
    show: (el, opener = el, at = null) => {
      current.value = { path, name };
      registered.value?.value?.show(el, opener, at);
    },
  });

  const isOpenFor = (path) => current.value.path === path && registered.value?.value?.open === true;

  if (menu) {
    registered.value = menu;
    onScopeDispose(() => {
      if (registered.value === menu) registered.value = null;
    });
  }

  return { items, current, pick, menuFor, isOpenFor };
};
