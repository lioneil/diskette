import { onMounted, onScopeDispose, watch } from 'vue';
import { usePlanningNewTicket } from '@/composables/usePlanningNewTicket.js';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';
import { usePlanningEpicsSheetState } from '@/composables/usePlanningEpicsSheetState.js';

// The main area's width from which the Epics card sits beside the lists, in pixels.
const WIDE_FROM = 1024;

/**
 * Tells whether the main area is wide enough for the Epics card and holds the open state of the narrow-width sheet.
 * The width is the main area's, read when the page mounts and whenever the area resizes. The area counts as wide until
 * it is measured, and when it cannot be measured. The sheet closes when the area grows wide, and closing it empties
 * the epics search.
 *
 * @returns {{
 *   wide: import('vue').Ref<boolean>,
 *   sheetOpen: import('vue').Ref<boolean>,
 *   openSheet: () => void,
 *   closeSheet: (options?: { restoreFocus?: boolean }) => Promise<void>,
 *   onSheetClose: (restoreFocus: boolean) => void,
 *   onSheetNew: () => Promise<void>,
 * }} Whether the area is 1024 px wide or wider, the sheet's state, and the functions
 *   that open it and close it, the latter optionally putting focus back on the Epics button, the handler for the
 *   sheet's close event, which carries that choice as a boolean, and the handler for its New epic event, which closes
 *   the sheet, puts focus on the Epics button and opens the New epic modal.
 */
export const usePlanningEpicsLayout = () => {
  const { sheetOpen, wide, closeSheet } = usePlanningEpicsSheetState();
  const { query } = usePlanningEpics();
  const { newEpic } = usePlanningNewTicket();
  let observer = null;

  onMounted(() => {
    const main = document.getElementById('main');
    if (!main || typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const width = entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      wide.value = width >= WIDE_FROM;
    });
    observer.observe(main);
  });

  onScopeDispose(() => {
    observer?.disconnect();
    observer = null;
    sheetOpen.value = false;
  });

  watch(wide, (now) => {
    if (now) sheetOpen.value = false;
  });

  // The search is not kept, so the card opens with none.
  watch(sheetOpen, (now) => {
    if (!now) query.value = '';
  });

  const openSheet = () => {
    sheetOpen.value = true;
  };

  const onSheetClose = (restoreFocus) => closeSheet({ restoreFocus });

  // The page behind the sheet is inert until the sheet is gone, so the sheet closes and the Epics button takes focus
  // before the modal opens, which makes the button the modal's opener.
  const onSheetNew = async () => {
    await closeSheet({ restoreFocus: true });
    newEpic();
  };

  return { wide, sheetOpen, openSheet, closeSheet, onSheetClose, onSheetNew };
};
