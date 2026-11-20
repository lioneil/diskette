import { toValue } from 'vue';

/**
 * Clears a search field: from its clear button, or with Escape while the field holds text. A field that
 * is empty, or does not clear, leaves Escape to whatever else listens for it, such as the ticket drawer.
 *
 * @param {import('vue').Ref<string>} model - The field's text.
 * @param {import('vue').Ref<HTMLInputElement|null>} input - The field's input element.
 * @param {boolean|(() => boolean)} [clearable] - Whether the field clears at all; true when omitted.
 * @param {() => void} [beforeClear] - Runs when the clear button is pressed, before the field empties.
 * @returns {{ clear: () => void, press: () => void, onKeydown: (e: KeyboardEvent) => void }} The clear
 *   action, the clear button's press handler and the field's keydown handler.
 */
export const useSearchInput = (model, input, clearable = true, beforeClear = undefined) => {
  /** Empties the field and puts the caret back in it, ready for the next search. */
  const clear = () => {
    model.value = '';
    input.value?.focus();
  };

  /** The clear button's press: tells `beforeClear` first, so it can read the text the field held. */
  const press = () => {
    beforeClear?.();
    clear();
  };

  /** Claims Escape only when there is text to clear, so the key still closes the drawer from an empty field. */
  const onKeydown = (e) => {
    if (e.key !== 'Escape' || !toValue(clearable) || model.value === '') return;
    e.preventDefault();
    clear();
  };

  return { clear, press, onKeydown };
};
