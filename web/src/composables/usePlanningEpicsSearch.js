import { ref } from 'vue';
import { usePlanningEpicsSheetState } from '@/composables/usePlanningEpicsSheetState.js';

// Whether the side card can be searched. Only the side card sets it, shown or hidden.
const canSearch = ref(false);
// Whether Shift+F asked for the search and no card has taken the request yet.
const isRequested = ref(false);

/**
 * The route of the Shift+F request to the Epics card that shows. The side card takes a request while the area is wide,
 * and the sheet's card while it is narrow, where the request also opens the sheet.
 *
 * @returns {{
 *   isRequested: import('vue').Ref<boolean>,
 *   canSearch: import('vue').Ref<boolean>,
 *   request: () => boolean,
 *   take: (sheet: boolean) => boolean,
 * }} Whether a request waits, whether a card can search, the function that asks for the search and returns false when
 *   no card can search, and the function a card calls to take the request, given whether it is the sheet's card.
 */
export const usePlanningEpicsSearch = () => {
  const { sheetOpen, wide } = usePlanningEpicsSheetState();

  const request = () => {
    if (!canSearch.value) return false;
    isRequested.value = true;
    if (!wide.value) sheetOpen.value = true;
    return true;
  };

  // The side card takes a request while the area is wide; the sheet's card while it is narrow.
  const take = (sheet) => {
    if (!isRequested.value || sheet === wide.value) return false;
    isRequested.value = false;
    return true;
  };

  return { isRequested, canSearch, request, take };
};
