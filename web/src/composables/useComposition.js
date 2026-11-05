/**
 * Guards Enter and Escape against an input method editor that is composing text. Those keys then belong to the editor
 * (they pick or dismiss a candidate), so the handlers do nothing and leave the default alone. Outside composition each
 * handler prevents the default and runs the function given for it.
 *
 * @param {{ enter?: () => void, escape?: () => void }} handlers - What Enter and Escape run.
 * @returns {{
 *   isComposing: (event: globalThis.KeyboardEvent) => boolean,
 *   onEnter: (event: globalThis.KeyboardEvent) => void,
 *   onEscape: (event: globalThis.KeyboardEvent) => void,
 * }} The check for a composing key event, and the keydown handlers for Enter and Escape.
 */
export const useComposition = ({ enter, escape }) => {
  const isComposing = (event) => event.isComposing || event.keyCode === 229;

  const guard = (handler) => (event) => {
    if (isComposing(event)) return;
    event.preventDefault();
    handler?.();
  };

  return { isComposing, onEnter: guard(enter), onEscape: guard(escape) };
};
