import { nextTick, useTemplateRef, watch } from 'vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';

// The drawer panel reads its handles only while they show, and the sheet never shows them.
const NO_HANDLES = Object.freeze({});

/**
 * The behavior of the Epics sheet: Tab stays inside its panel while it is open, a free Escape closes it, and the close
 * button takes focus when it opens, so a phone's keyboard does not rise with it.
 *
 * @param {{ open: boolean }} props - The sheet's props.
 * @param {{ (e: 'close', restoreFocus: boolean): void, (e: 'open', code: string): void }} emit - The sheet's emit.
 * @returns {{
 *   noHandles: Readonly<object>,
 *   onKeydown: (e: KeyboardEvent) => void,
 *   onOpen: (code: string) => void,
 * }} The stand-in for the panel's resize state, the panel's key handler and the handler for a picked ticket line. The
 *   panel must carry the template ref `panel`.
 */
export const usePlanningEpicsSheet = (props, emit) => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const panel = useTemplateRef('panel');
  useFocusTrap(useComponentElement(panel), () => props.open);

  // A field that handles Escape itself, such as the filter holding text, prevents the default, so only a free Escape closes.
  const onKeydown = (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) emit('close', true);
  };

  // The picked line opens its ticket, which has the drawer take the focus, so the sheet closes without taking it.
  const onOpen = (code) => {
    emit('close', false);
    emit('open', code);
  };

  watch(
    () => props.open,
    async (now) => {
      if (!now) return;
      await nextTick();
      /** @type {HTMLElement | null | undefined} */ (panel.value?.$el?.querySelector('[data-epics-close]'))?.focus();
    },
  );

  return { noHandles: NO_HANDLES, onKeydown, onOpen };
};
