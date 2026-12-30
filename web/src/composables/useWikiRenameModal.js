import { onScopeDispose } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';
import { useWikiRename } from '@/composables/useWikiRename.js';

/**
 * The Rename page dialog's own state, which closes the dialog when its component goes: one left open behind the wiki
 * would keep the board's keys off. It is called from the dialog's setup.
 *
 * @returns {ReturnType<typeof useWikiRename>} What `useWikiRename` returns.
 */
export const useWikiRenameModal = () => {
  const overlay = useOverlay();
  const rename = useWikiRename();

  onScopeDispose(() => {
    if (rename.isOpen.value) overlay.close({ restore: false });
  });

  return rename;
};
