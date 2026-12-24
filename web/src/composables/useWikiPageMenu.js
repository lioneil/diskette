import { onScopeDispose, ref, shallowRef } from 'vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconLink from '@/components/icons/IconLink.vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useWikiPages } from '@/composables/useWikiPages.js';

const ITEMS = Object.freeze([
  { key: 'copy-link', label: 'Copy link', icon: IconLink },
  { key: 'copy-path', label: 'Copy file path', icon: IconCopy },
]);

// One menu serves every row: the component that holds it registers its ref, and a row opens it for its page.
const registered = shallowRef(null);
const current = ref({ path: '', name: '' });

/**
 * The one menu of a row of the page tree, opened by a right click, the Menu key or Shift+F10, with Copy link and Copy
 * file path.
 *
 * @param {import('vue').Ref<{
 *   show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>,
 *   open: boolean,
 * } | null> | null} [menu] - The ref of the `DropMenu`, given by the component that holds the menu so rows can open it.
 * @returns {{
 *   items: ReadonlyArray<{ key: string, label: string, icon: import('vue').Component }>,
 *   current: import('vue').Ref<{ path: string, name: string }>,
 *   pick: (key: string) => void,
 *   menuFor: (path: string, name: string) => { show: (el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void },
 *   isOpenFor: (path: string) => boolean,
 * }} The menu's items, the page the menu is for, the handler for a picked key, the way a row opens the menu for its
 *   page, and whether the menu is open for a page.
 */
export const useWikiPageMenu = (menu = null) => {
  const { routeFor } = useWikiPages();
  const { copy, copyPath } = useClipboard();

  const pick = (key) => {
    const { path } = current.value;
    if (key === 'copy-link') copy(`${window.location.origin}${routeFor(path)}`, 'Link copied');
    else copyPath(`docs/wiki/${path}.md`);
  };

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

  return { items: ITEMS, current, pick, menuFor, isOpenFor };
};
