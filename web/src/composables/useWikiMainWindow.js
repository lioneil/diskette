import { onScopeDispose, watch } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiPagesSheetState } from '@/composables/useWikiPagesSheetState.js';
import { useWikiTree } from '@/composables/useWikiTree.js';

/**
 * What the wiki loads and keeps in step: the page list and the tickets, which the drawer, the sidebar's count and the
 * ticket links need, the tree's open page, and the Pages sheet, which closes when the window grows past a phone's and
 * when the wiki goes away.
 *
 * @returns {{
 *   isPhone: import('vue').Ref<boolean>,
 *   sheetOpen: import('vue').Ref<boolean>,
 * }} Whether the window is a phone's, and whether the Pages sheet is open.
 */
export const useWikiMainWindow = () => {
  const { load: loadTickets } = useBoard();
  const { load: loadPages } = useWikiPages();
  const { current } = useWikiAddress();
  const { showPage } = useWikiTree();
  const { sheetOpen, closeSheet } = useWikiPagesSheetState();
  const isPhone = useMediaQuery('(max-width: 760px)');

  loadPages();
  loadTickets();
  watch(current, showPage, { immediate: true });
  watch(isPhone, (isNarrow) => {
    if (!isNarrow) closeSheet();
  });
  onScopeDispose(() => closeSheet());

  return { isPhone, sheetOpen };
};
