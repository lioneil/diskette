import { nextTick, onMounted, onScopeDispose, ref, watch } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

// The main area's width from which the Epics card sits beside the lists, in pixels.
const WIDE_FROM = 1024;

/**
 * Tells whether the main area is wide enough for the Epics card and holds the open state of the narrow-width sheet.
 * The width is the main area's, read when the page mounts and whenever the area resizes. The area counts as wide until
 * it is measured, and when it cannot be measured. The sheet closes when the area grows wide.
 *
 * @returns {{
 *   wide: import('vue').Ref<boolean>,
 *   isPhone: import('vue').Ref<boolean>,
 *   sheetOpen: import('vue').Ref<boolean>,
 *   openSheet: () => void,
 *   closeSheet: (options?: { restoreFocus?: boolean }) => void,
 *   onSheetClose: (restoreFocus: boolean) => void,
 * }} Whether the area is 1024 px wide or wider, whether the window is a phone's, the sheet's state, and the functions
 *   that open it and close it, the latter optionally putting focus back on the Epics button, and the handler for the
 *   sheet's close event, which carries that choice as a boolean.
 */
export const usePlanningEpicsLayout = () => {
  const wide = ref(true);
  const isPhone = useMediaQuery('(max-width: 760px)');
  const sheetOpen = ref(false);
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

  return { wide, isPhone, sheetOpen, openSheet, closeSheet, onSheetClose };
};
