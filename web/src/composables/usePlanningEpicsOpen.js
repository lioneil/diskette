import { usePlanningEpicsNavigation } from '@/composables/usePlanningEpicsNavigation.js';
import { usePlanningNewTicket } from '@/composables/usePlanningNewTicket.js';

/**
 * The buttons of the Epics card: picking an epic remembers whether it is in the card or in its sheet, so focus goes
 * back there when the drawer closes, and tells the parent to open it. The New epic button opens the modal from the side
 * card, and in a sheet asks the sheet to do it, since the sheet must close first.
 *
 * @param {{ sheet: boolean }} props - The card's props.
 * @param {{ (e: 'open', code: string): void, (e: 'new'): void }} emit - The card's emit.
 * @returns {{ onOpen: (code: string) => void, onNew: () => void }} The handlers of a picked epic and of New epic.
 */
export const usePlanningEpicsOpen = (props, emit) => {
  const { rememberOpener } = usePlanningEpicsNavigation();
  const { newEpic } = usePlanningNewTicket();

  const onOpen = (code) => {
    rememberOpener(code, props.sheet ? 'sheet' : 'card');
    emit('open', code);
  };

  const onNew = () => {
    if (props.sheet) emit('new');
    else newEpic();
  };

  return { onOpen, onNew };
};
