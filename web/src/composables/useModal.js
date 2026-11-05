import { inject, provide } from 'vue';

const key = Symbol('modal');

/**
 * @typedef {object} ModalState
 * @property {() => void} close - Asks the modal's owner to close it.
 * @property {import('vue').Ref<boolean>} closable - Whether the header shows a close button.
 * @property {import('vue').Ref<boolean>} autofocusClose - Whether the close button takes focus when the modal opens.
 * @property {import('vue').Ref<boolean>} flush - Whether the parts run edge to edge, without the dialog's own padding.
 * @property {string} titleId - The id the title carries, which the dialog names itself by.
 */

/**
 * Shares a modal's state with its parts. Given a state, it provides that state to the parts below it; called with none, it returns the state the enclosing `Modal` provided.
 *
 * @param {ModalState} [modal] - The state to provide.
 * @returns {ModalState} The state of the modal.
 */
export const useModal = (modal) => {
  if (modal) {
    provide(key, modal);

    return modal;
  }

  return /** @type {ModalState} */ (inject(key));
};
