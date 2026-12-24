import { useRouter } from 'vue-router';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiPagesSheetState } from '@/composables/useWikiPagesSheetState.js';
import { useWikiTree } from '@/composables/useWikiTree.js';

/**
 * What a click, a key and the focus do in the page tree.
 *
 * @param {() => void} onPick - Called once a row's page has opened.
 * @param {() => void} onEscape - Called when Escape leaves the tree.
 * @returns {{
 *   onClick: (e: MouseEvent) => void,
 *   onKeydown: (e: KeyboardEvent) => void,
 *   onFocusin: (e: FocusEvent) => void,
 * }} The tree's click, key and focus handlers.
 */
export const useWikiPageTree = (onPick, onEscape) => {
  const router = useRouter();
  const { routeFor } = useWikiPages();
  const { sheetOpen } = useWikiPagesSheetState();
  const { rows, toggle, focused } = useWikiTree();

  /** Does what a click on a row's name does: opens its page, or toggles a folder that has none. */
  const activate = async (row) => {
    if (!row.path) {
      toggle(row);
      return;
    }
    await router.push(routeFor(row.path));
    onPick();
  };

  const itemOf = (e) =>
    /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[role="treeitem"]'));
  const rowOf = (item) => rows.value.find((r) => r.key === item?.dataset.key);

  const onClick = (e) => {
    const row = rowOf(itemOf(e));
    if (!row) return;
    if (row.isFolder && e.target.closest('[data-chevron]')) toggle(row);
    else activate(row);
  };

  const onKeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const row = rowOf(itemOf(e));
    if (!row) return;
    // Under the sheet, Escape is the sheet's, which closes it.
    if (e.key === 'Escape') {
      if (sheetOpen.value) return;
      e.preventDefault();
      onEscape();
      return;
    }
    const tree = /** @type {HTMLElement} */ (e.currentTarget);
    const focus = (to) => {
      if (!to) return;
      /** @type {HTMLElement | null} */ (tree.querySelector(`[data-key="${CSS.escape(to.key)}"]`))?.focus();
    };
    const at = rows.value.indexOf(row);
    const keys = {
      ArrowUp: () => focus(rows.value[at - 1]),
      ArrowDown: () => focus(rows.value[at + 1]),
      Home: () => focus(rows.value[0]),
      End: () => focus(rows.value.at(-1)),
      ArrowRight: () => {
        if (!row.isFolder) return;
        if (!row.isExpanded) toggle(row);
        else if (rows.value[at + 1]?.parent === row.key) focus(rows.value[at + 1]);
      },
      ArrowLeft: () => {
        if (row.isExpanded) toggle(row);
        else focus(rows.value.find((r) => r.key === row.parent));
      },
      Enter: () => activate(row),
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  };

  const onFocusin = (e) => {
    focused.value = itemOf(e)?.dataset.key ?? '';
  };

  return { onClick, onKeydown, onFocusin };
};
