import { onScopeDispose, ref } from 'vue';

// The path of the page being edited, empty while none is. One page is edited at a time.
const target = ref('');
// The functions of the component that holds the editor.
let registered = null;
// The path asked for while no editor was mounted, which the next one opens.
let waiting = '';

/**
 * Opens the editor on a page, after asking about a changed edit of another one. With no editor mounted, as before the
 * wiki is on screen, the next one to mount opens the page.
 *
 * @param {string} path - The page's path.
 */
const edit = async (path) => {
  if (registered) await registered.open(path);
  else waiting = path;
};

/**
 * Closes the open edit, asking first when its text changed.
 *
 * @returns {Promise<boolean>} Whether no edit is open any more, false when the user keeps it.
 */
const leave = async () => registered?.leave() ?? true;

/** Puts the focus on the open page: in the text while it is edited, and on its heading otherwise. */
const focusPage = () => registered?.focusPage();

/**
 * Takes the functions that run an edit, until the caller's scope ends.
 *
 * @param {{
 *   open: (path: string) => Promise<void>,
 *   leave: () => Promise<boolean>,
 *   focusPage: () => void,
 * }} editor - What `edit`, `leave` and `focusPage` call.
 */
const register = (editor) => {
  registered = editor;
  onScopeDispose(() => {
    if (registered === editor) registered = null;
  });
  if (waiting) {
    const path = waiting;
    waiting = '';
    editor.open(path);
  }
};

/**
 * The one way any button, menu or key starts or leaves the edit of a wiki page.
 *
 * @returns {{
 *   target: import('vue').Ref<string>,
 *   edit: (path: string) => Promise<void>,
 *   leave: () => Promise<boolean>,
 *   focusPage: () => void,
 *   register: (editor: {
 *     open: (path: string) => Promise<void>,
 *     leave: () => Promise<boolean>,
 *     focusPage: () => void,
 *   }) => void,
 * }} The path of the page being edited (empty while none is), the function that opens the editor on a page, the
 *   function that closes the open edit and resolves false when the user keeps it, the function that focuses the open
 *   page, and the function through which the component holding the editor takes these calls.
 */
export const useWikiEditing = () => ({ target, edit, leave, focusPage, register });
