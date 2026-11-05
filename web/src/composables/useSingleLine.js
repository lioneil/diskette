/**
 * Keeps a textarea to one line of text. Enter runs the commit handler, and pasted or dropped text has its line breaks
 * turned into spaces, inserted at the selection so the caret lands after it.
 *
 * @param {() => void} commit - Runs when the user presses Enter.
 * @returns {{
 *   flatten: (text: string) => string,
 *   beforeInput: (event: globalThis.InputEvent) => void,
 * }} The function that turns line breaks into spaces, and the `beforeinput` handler of the textarea.
 */
export const useSingleLine = (commit) => {
  const flatten = (text) => text.replace(/\s*[\r\n]+\s*/g, ' ');

  const beforeInput = (event) => {
    const type = event.inputType;
    if (type === 'insertLineBreak' || type === 'insertParagraph') {
      event.preventDefault();
      commit();
      return;
    }
    if (type !== 'insertFromPaste' && type !== 'insertFromDrop') return;
    const text = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';
    if (!/[\r\n]/.test(text)) return;
    event.preventDefault();
    const el = /** @type {globalThis.HTMLTextAreaElement} */ (event.target);
    const clean = flatten(text);
    // insertText keeps the browser's undo history. Without it, setRangeText still puts the caret after the text.
    if (el.ownerDocument.execCommand?.('insertText', false, clean)) return;
    el.setRangeText(clean, el.selectionStart, el.selectionEnd, 'end');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };

  return { flatten, beforeInput };
};
