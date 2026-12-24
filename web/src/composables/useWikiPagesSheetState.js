import { nextTick, ref } from 'vue';

// The page has one Pages sheet, so whether it is open is shared by everything that reads it.
const sheetOpen = ref(false);

/** Opens the sheet. */
const openSheet = () => {
  sheetOpen.value = true;
};

/** Closes the sheet and, when asked, puts focus back on the button that opened it. */
const closeSheet = async ({ restoreFocus = false } = {}) => {
  sheetOpen.value = false;
  if (!restoreFocus) return;
  await nextTick();
  /** @type {HTMLElement | null} */ (document.querySelector('[data-wiki-pages-button]'))?.focus();
};

/**
 * Whether the wiki's Pages sheet is open, with the ways to open and close it. The header's button opens it, and the
 * board's shortcuts and the page tree read it to stay quiet under the sheet.
 *
 * @returns {{
 *   sheetOpen: import('vue').Ref<boolean>,
 *   openSheet: () => void,
 *   closeSheet: (options?: { restoreFocus?: boolean }) => Promise<void>,
 * }} The shared open state, the function that opens the sheet, and the function that closes it, optionally putting
 *   focus back on the Pages button.
 */
export const useWikiPagesSheetState = () => ({ sheetOpen, openSheet, closeSheet });
