import { usePlanningEpicsNavigation } from '@/composables/usePlanningEpicsNavigation.js';

/**
 * The pick of a ticket line in the Epics card: it remembers whether the line is in the card or in its sheet, so focus
 * goes back there when the drawer closes, and tells the parent to open the ticket.
 *
 * @param {{ sheet: boolean }} props - The card's props.
 * @param {(e: 'open', code: string) => void} emit - The card's emit.
 * @returns {{ onOpen: (code: string) => void }} The handler of a picked ticket line.
 */
export const usePlanningEpicsOpen = (props, emit) => {
  const { rememberOpener } = usePlanningEpicsNavigation();

  const onOpen = (code) => {
    rememberOpener(code, props.sheet ? 'sheet' : 'card');
    emit('open', code);
  };

  return { onOpen };
};
