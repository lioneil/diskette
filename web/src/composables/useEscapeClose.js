import { onMounted, onScopeDispose } from 'vue';

/**
 * Calls a function on Escape for as long as a dialog is mounted. The listener runs in the capture phase and stops the
 * key, so the page behind never sees it. Escape in an open menu closes only the menu.
 *
 * @param {() => void} close - Closes the dialog.
 */
export const useEscapeClose = (close) => {
  const onKey = (e) => {
    if (e.key !== 'Escape' || document.activeElement?.closest('[data-popover="menu"]')) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  onMounted(() => document.addEventListener('keydown', onKey, true));
  onScopeDispose(() => document.removeEventListener('keydown', onKey, true));
};
