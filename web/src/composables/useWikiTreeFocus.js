import { nextTick, useTemplateRef, watch } from 'vue';
import { useWikiPages } from '@/composables/useWikiPages.js';

/**
 * Keeps the focus in the page tree when the row that has it goes with its file: it moves to the row that takes Tab.
 * The tree's root must carry the template ref `tree`.
 */
export const useWikiTreeFocus = () => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const tree = useTemplateRef('tree');
  const { pages } = useWikiPages();
  // The rows are still drawn when the new list arrives, so the focused one can be read.
  watch(pages, async () => {
    const element = tree.value?.$el;
    const row = document.activeElement;
    if (!row || !element?.contains(row)) return;
    await nextTick();
    if (row.isConnected || document.activeElement !== document.body) return;
    /** @type {HTMLElement | null} */ (element.querySelector('[role="treeitem"][tabindex="0"]'))?.focus();
  });
};
