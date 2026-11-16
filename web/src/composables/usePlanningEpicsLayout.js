import { nextTick, onMounted, onScopeDispose, ref, watch } from 'vue';
import { usePlanningNewTicket } from '@/composables/usePlanningNewTicket.js';
import { usePlanningEpicsSheetState } from '@/composables/usePlanningEpicsSheetState.js';

// The main area's width from which the Epics card sits beside the lists, in pixels.
const WIDE_FROM = 1024;

/**
 * Tells whether the main area is wide enough for the Epics card and holds the open state of the narrow-width sheet.
 * The width is the main area's, read when the page mounts and whenever the area resizes. The area counts as wide until
 * it is measured, and when it cannot be measured. The sheet closes when the area grows wide.
 *
 * @returns {{
 *   wide: import('vue').Ref<boolean>,
 *   sheetOpen: import('vue').Ref<boolean>,
 *   openSheet: () => void,
 *   closeSheet: (options?: { restoreFocus?: boolean }) => void,
 *   onSheetClose: (restoreFocus: boolean) => void,
 *   onSheetNew: () => Promise<void>,
 * }} Whether the area is 1024 px wide or wider, the sheet's state, and the functions
 *   that open it and close it, the latter optionally putting focus back on the Epics button, the handler for the
 *   sheet's close event, which carries that choice as a boolean, and the handler for its New epic event, which closes
 *   the sheet, puts focus on the Epics button and opens the New epic modal.
 */
export const usePlanningEpicsLayout = () => {
  const wide = ref(true);
  const { sheetOpen } = usePlanningEpicsSheetState();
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

  const openSheet = () => {
    sheetOpen.value = true;
  };

  const closeSheet = async ({ restoreFocus = false } = {}) => {
    sheetOpen.value = false;
    if (!restoreFocus) return;
    await nextTick();
    /** @type {HTMLElement | null} */ (document.querySelector('[data-epics-button]'))?.focus();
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
