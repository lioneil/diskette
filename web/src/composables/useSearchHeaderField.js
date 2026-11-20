/**
 * What happens in a search header's field: Escape and a clear press close it, and so does focus leaving it empty.
 * It also finds the field's input and magnifier for the header's focus moves and flight.
 *
 * @param {import('vue').Ref<string>} model - The field's text.
 * @param {import('vue').Ref<{ $el: HTMLElement } | null>} field - The template ref of the field's `SearchInput`.
 * @param {(focusButton: boolean) => void} close - Asks the header to close, and whether to focus its button after.
 * @returns {{
 *   onKeydown: (e: KeyboardEvent) => void,
 *   onClear: () => void,
 *   onFocusout: (e: FocusEvent) => void,
 *   focus: () => void,
 *   hasFocus: () => boolean,
 *   magnifier: () => Element | null,
 * }} The keydown, clear and focusout handlers, and the actions that focus the input, tell whether focus is in the field
 *   and find the magnifier.
 */
export const useSearchHeaderField = (model, field, close) => {
  /** Escape empties the field and closes it; the key is claimed so the ticket drawer behind keeps its own Escape. */
  const onKeydown = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    model.value = '';
    close(true);
  };

  /** The clear button closes the header when there is no text to clear; with text, the field only empties. */
  const onClear = () => {
    if (model.value === '') close(true);
  };

  /** Closes an empty field when focus leaves it, unless focus moves to the field's own clear button. */
  const onFocusout = (e) => {
    if (model.value !== '') return;
    const next = /** @type {Node | null} */ (e.relatedTarget);
    if (next && field.value?.$el.contains(next)) return;
    close(false);
  };

  /** Puts the focus in the input. */
  const focus = () => field.value?.$el.querySelector('input')?.focus();

  /**
   * Tells whether focus is in the field, its input or its clear button.
   *
   * @returns {boolean} True when the focused element is inside the field.
   */
  const hasFocus = () => field.value?.$el.contains(document.activeElement) ?? false;

  /**
   * Finds the magnifier icon.
   *
   * @returns {Element | null} The icon's element.
   */
  const magnifier = () => field.value?.$el.querySelector('svg') ?? null;

  return { onKeydown, onClear, onFocusout, focus, hasFocus, magnifier };
};
