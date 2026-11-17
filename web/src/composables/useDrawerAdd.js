import { useAddDocumentModal } from '@/composables/useAddDocumentModal.js';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

/**
 * The Add buttons of the drawer sections that expand a collapsed section first, so what Add opens is in view.
 *
 * @returns {{
 *   addDocument: (ticket: object, writes: object) => void,
 *   addTicket: (epic: string) => void,
 *   addLink: (isOpen: boolean, begin: () => void, toggle: () => void) => void,
 * }} Add document, which expands Documents and opens the Add document modal, Add ticket, which expands Tickets and opens
 *   New ticket with the epic fixed as its parent, and Add link, which on a collapsed Links
 *   expands it and shows the form unless `isOpen` says the form is already open, and otherwise calls `toggle`.
 */
export const useDrawerAdd = () => {
  const { isCollapsed, expand } = useDrawerCollapse();
  const { open } = useAddDocumentModal();
  const { open: openNewTicket } = useNewTicketModal();

  const addDocument = (ticket, writes) => {
    expand('documents');
    open(ticket, writes);
  };

  const addTicket = (epic) => {
    expand('tickets');
    openNewTicket('', { parent: epic });
  };

  const addLink = (isOpen, begin, toggle) => {
    if (isCollapsed('links')) {
      expand('links');
      if (!isOpen) begin();
    } else {
      toggle();
    }
  };

  return { addDocument, addTicket, addLink };
};
