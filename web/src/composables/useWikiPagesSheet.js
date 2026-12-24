import { nextTick, useTemplateRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { useWikiPagesSheetState } from '@/composables/useWikiPagesSheetState.js';
import { useWikiRevisit } from '@/composables/useWikiRevisit.js';

// The drawer panel reads its handles only while they show, and the sheet never shows them.
const NO_HANDLES = Object.freeze({});

/**
 * The behavior of the Pages sheet: Tab stays inside its panel while it is open, a free Escape closes it, and its close
 * button takes focus when it opens. A new page closes it, whether a row of the tree or a link picked the page, and so
 * do a link to the address already open and a ticket, which opens in the drawer under the sheet.
 *
 * @param {() => void} onPick - Called once the sheet has closed for a picked page.
 * @returns {{
 *   noHandles: Readonly<object>,
 *   sheetOpen: import('vue').Ref<boolean>,
 *   onKeydown: (e: KeyboardEvent) => void,
 *   onClose: () => void,
 *   pick: () => void,
 * }} The stand-in for the panel's resize state, whether the sheet is open, the panel's key handler, the handler that
 *   closes the sheet and returns focus to the Pages button, and the handler for a picked page. The panel must carry the
 *   template ref `panel`.
 */
export const useWikiPagesSheet = (onPick) => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const panel = useTemplateRef('panel');
  const route = useRoute();
  const { sheetOpen, closeSheet } = useWikiPagesSheetState();
  useFocusTrap(useComponentElement(panel), () => sheetOpen.value);
  const { revisits } = useWikiRevisit();
  watch(revisits, () => closeSheet());

  const onClose = () => closeSheet({ restoreFocus: true });

  const pick = () => {
    closeSheet();
    onPick();
  };

  // Only a free Escape closes the sheet: an open row menu takes its own.
  const onKeydown = (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) onClose();
  };

  watch(sheetOpen, async (now) => {
    if (!now) return;
    await nextTick();
    /** @type {HTMLElement | null | undefined} */ (panel.value?.$el?.querySelector('[data-wiki-pages-close]'))?.focus();
  });

  watch(
    () => [route.path, route.fullPath],
    ([path], [before]) => {
      if (!sheetOpen.value) return;
      if (path === before) closeSheet();
      else pick();
    },
  );

  return { noHandles: NO_HANDLES, sheetOpen, onKeydown, onClose, pick };
};
