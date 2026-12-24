import { computed, useTemplateRef } from 'vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useContextMenu } from '@/composables/useContextMenu.js';
import { useWikiPageMenu } from '@/composables/useWikiPageMenu.js';
import { useWikiTree } from '@/composables/useWikiTree.js';

/**
 * What one row of the page tree shows, and the gestures that open its menu. A folder with no README has no page to
 * copy, so it has no menu.
 *
 * @param {{ row: { key: string, name: string, path: string } }} props - The row's props.
 * @returns {{
 *   isCurrent: import('vue').ComputedRef<boolean>,
 *   isTabStop: import('vue').ComputedRef<boolean>,
 *   isMenuOpen: import('vue').ComputedRef<boolean>,
 *   children: import('vue').ComputedRef<ReturnType<ReturnType<typeof useWikiTree>['childrenOf']>>,
 *   onContextmenu: (e: MouseEvent) => void,
 *   onKeydown: (e: KeyboardEvent) => void,
 * }} Whether the row is the open page's, takes Tab or has its menu open, the rows under it, and its handlers for
 *   `contextmenu` and `keydown`. The row's element must carry the template ref `row`.
 */
export const useWikiPageTreeRow = (props) => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const element = useTemplateRef('row');
  const { current, tabKey, childrenOf } = useWikiTree();
  const { menuFor, isOpenFor } = useWikiPageMenu();
  const menu = useContextMenu(
    () => (props.row.path ? menuFor(props.row.path, props.row.name) : null),
    useComponentElement(element),
  );

  const isCurrent = computed(() => props.row.path !== '' && props.row.path === current.value);
  const isTabStop = computed(() => props.row.key === tabKey.value);
  const isMenuOpen = computed(() => props.row.path !== '' && isOpenFor(props.row.path));
  const children = computed(() => childrenOf(props.row.key));

  const onContextmenu = (e) => {
    if (props.row.path) menu.onContextmenu(e);
  };
  const onKeydown = (e) => {
    if (props.row.path) menu.onKeydown(e);
  };

  return { isCurrent, isTabStop, isMenuOpen, children, onContextmenu, onKeydown };
};
