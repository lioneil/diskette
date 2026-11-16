import { ref } from 'vue';

// The page has one Epics sheet, so whether it is open is shared by everything that reads it.
const sheetOpen = ref(false);

/**
 * Whether the Planning page's Epics sheet is open. The sheet's layout state writes it, and the board's shortcuts read it
 * to stay quiet under the sheet.
 *
 * @returns {{ sheetOpen: import('vue').Ref<boolean> }} The shared open state.
 */
export const usePlanningEpicsSheetState = () => ({ sheetOpen });
