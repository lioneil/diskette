import { nextTick, ref } from 'vue';

// The page has one Epics sheet, so whether it is open is shared by everything that reads it.
const sheetOpen = ref(false);
// The main area counts as wide until it is measured. The layout writes it and the search request reads it.
const wide = ref(true);

const closeSheet = async ({ restoreFocus = false } = {}) => {
  sheetOpen.value = false;
  if (!restoreFocus) return;
  await nextTick();
  const button = /** @type {HTMLElement | null} */ (document.querySelector('[data-epics-button]'));
  button?.focus();
  // The page header hides the button while its search is open, and a hidden button cannot take focus; the field that
  // hides it does.
  if (button && document.activeElement === button) return;
  /** @type {HTMLElement | null} */ (document.querySelector('[data-planning-search] input'))?.focus();
};

/**
 * Whether the Planning page's Epics sheet is open, and the way to close it. The sheet's layout state writes the open
 * state and the width, the board's shortcuts read it to stay quiet under the sheet, and the epic menu inside the sheet
 * closes it.
 *
 * @returns {{
 *   sheetOpen: import('vue').Ref<boolean>,
 *   wide: import('vue').Ref<boolean>,
 *   closeSheet: (options?: { restoreFocus?: boolean }) => Promise<void>,
 * }} The shared open state, whether the main area is wide, and the function that closes the sheet, optionally putting
 *   focus back on the Epics button, or on the page header's search field when the open header hides the button.
 */
export const usePlanningEpicsSheetState = () => ({ sheetOpen, wide, closeSheet });
