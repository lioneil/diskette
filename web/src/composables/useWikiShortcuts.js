import { onScopeDispose } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiNewPage } from '@/composables/useWikiNewPage.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiPagesSheetState } from '@/composables/useWikiPagesSheetState.js';
import { useWikiRename } from '@/composables/useWikiRename.js';

/**
 * The keys of a wiki page, looked up in the wiki group of the shared shortcut table. A key runs only with no Ctrl, Cmd
 * or Alt held, nothing being typed, no dialog, palette, menu or Pages sheet open, and no ticket open over the page.
 * Every row changes a page, so none runs on a board without write access.
 */
export const useWikiShortcuts = () => {
  const { canWrite } = useMeta();
  const { isAnyOpen } = useOverlay();
  const { sheetOpen } = useWikiPagesSheetState();
  const { isOpen: isTicketOpen } = useTicketRoute();
  const { current } = useWikiAddress();
  const { findRow, isTyping } = useShortcutTable();
  const { edit } = useWikiEditing();
  const { open: newPage } = useWikiNewPage();
  const { pages } = useWikiPages();
  const { open: rename } = useWikiRename();

  // Each returns false when it cannot run, so the key is left alone.
  const actions = {
    edit: () => {
      if (!current.value) return false;
      edit(current.value);
    },
    newPage: () => {
      newPage();
    },
    rename: () => {
      if (!current.value || pages.value.find((page) => page.path === current.value)?.reserved) return false;
      rename(current.value);
    },
  };

  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.repeat || !canWrite.value) return;
    if (isAnyOpen.value || sheetOpen.value || isTicketOpen.value) return;
    if (document.querySelector('[data-popover]') || isTyping(e.target)) return;
    const row = findRow('wiki', e);
    if (row && actions[row.action]() !== false) e.preventDefault();
  };

  document.addEventListener('keydown', onKey);
  onScopeDispose(() => document.removeEventListener('keydown', onKey));
};
