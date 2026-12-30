import { onScopeDispose, shallowRef } from 'vue';

/**
 * The open edit as the wiki page's editor reads it.
 *
 * @typedef {object} WikiPageEdit
 * @property {import('vue').ComputedRef<{ label: string, said: string }>} names - The editor's accessible name and what
 *   its notices call the page.
 * @property {import('vue').Ref<string>} state - The edit session's state.
 * @property {import('vue').Ref<{ hash: string, value: string }>} base - The hash and text the edit began from.
 * @property {import('vue').ComputedRef<string>} theirs - The version on disk.
 * @property {import('vue').Ref<boolean>} isSaving - Whether a save is in flight.
 * @property {(instance: object | null) => void} attach - Takes the Markdown editor's instance.
 * @property {(text: string) => Promise<void>} save - Saves the text.
 * @property {() => Promise<void>} discard - Cancels after asking when the text changed.
 * @property {() => Promise<void>} drop - Drops the edit of a removed page.
 * @property {() => Promise<void>} keep - Keeps this edit over the file.
 * @property {() => Promise<void>} take - Takes the file's version.
 * @property {() => Promise<void>} copy - Copies the edit and closes.
 * @property {() => Promise<void>} reload - Starts again from the version on disk.
 */

/** @type {import('vue').ShallowRef<WikiPageEdit | null>} The edit of the wiki page on screen. */
const shared = shallowRef(null);

/**
 * Shares the edit of the wiki page between the page, which runs it, and its editor.
 *
 * @returns {WikiPageEdit & { share: (edit: WikiPageEdit) => void }} The open edit, and the function through which the
 *   page offers it until its scope ends. The editor mounts only while the page holds one.
 */
export const useWikiPageEditor = () => {
  const share = (edit) => {
    shared.value = edit;
    onScopeDispose(() => {
      if (shared.value === edit) shared.value = null;
    });
  };

  return { .../** @type {WikiPageEdit} */ (shared.value), share };
};
