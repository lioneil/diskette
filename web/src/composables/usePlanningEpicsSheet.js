import { nextTick, useTemplateRef, watch } from 'vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { usePlanningNewTicket } from '@/composables/usePlanningNewTicket.js';

// The drawer panel reads its handles only while they show, and the sheet never shows them.
const NO_HANDLES = Object.freeze({});

/**
 * The behavior of the Epics sheet: Tab stays inside its panel while it is open, a free Escape closes it, and the close
 * button takes focus when it opens, so a phone's keyboard does not rise with it. New epic closes the sheet, then opens
 * the modal from the Epics button, so Cancel and Escape return focus there.
 *
 * @param {{ open: boolean }} props - The sheet's props.
 * @param {{ (e: 'close', restoreFocus: boolean): void, (e: 'open', code: string): void, (e: 'new'): void }} emit - The sheet's emit.
 * @returns {{
 *   noHandles: Readonly<object>,
 *   onKeydown: (e: KeyboardEvent) => void,
 *   onOpen: (code: string) => void,
 *   onNew: () => Promise<void>,
 * }} The stand-in for the panel's resize state, the panel's key handler, the handler for a picked epic and the handler
 *   for New epic. The panel must carry the template ref `panel`.
 */
export const usePlanningEpicsSheet = (props, emit) => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const panel = useTemplateRef('panel');
  useFocusTrap(useComponentElement(panel), () => props.open);
  const { newEpic } = usePlanningNewTicket();

  // Only a free Escape closes the sheet.
  const onKeydown = (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) emit('close', true);
  };

  // The picked epic opens in the drawer, which has the drawer take the focus, so the sheet closes without taking it.
  const onOpen = (code) => {
    emit('close', false);
    emit('open', code);
  };

  // The page behind the sheet is inert until the sheet is gone, so the sheet closes and a tick passes before the Epics
  // button takes focus, which makes it the modal's opener.
  const onNew = async () => {
    emit('close', false);
    await nextTick();
    /** @type {HTMLElement | null} */ (document.querySelector('[data-epics-button]'))?.focus();
    newEpic();
  };

  watch(
    () => props.open,
    async (now) => {
      if (!now) return;
      await nextTick();
      /** @type {HTMLElement | null | undefined} */ (panel.value?.$el?.querySelector('[data-epics-close]'))?.focus();
    },
  );

  return { noHandles: NO_HANDLES, onKeydown, onOpen, onNew };
};
