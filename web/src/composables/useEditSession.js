import { computed, ref, watch } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

/**
 * What an edit session edits.
 *
 * @typedef {object} EditSource
 * @property {string} name - What is edited, for the confirms, such as "description".
 * @property {string} [discardMessage] - What the question before the text is dropped says, for a source whose text
 *   was never saved.
 * @property {string} [replaceMessage] - What the question before Reload drops the edit says, for a source that is not a
 *   field.
 * @property {() => { hash: string, value: string }} read - What the board shows now.
 * @property {(value: string, hash: string, said: string, isGone: boolean) => Promise<{
 *   saved?: object,
 *   conflict?: import('@/api/client.js').ApiError,
 *   error?: import('@/api/client.js').ApiError,
 * }>} save - Saves the value over the version with that hash, and reports `said` when it saved. `isGone` says that
 *   the value writes back a file that was removed.
 * @property {string} [code] - The ticket whose live events mark the edit as changed on disk. A source without one is not
 *   watched.
 * @property {(code: string, hash: string) => Promise<boolean>} [isOwn] - Whether this board wrote that version of the
 *   ticket. A source with a `code` has it.
 */

/**
 * Provides one open edit of a saved text. It remembers the hash and text the edit began from, notices when the file
 * changes on disk meanwhile, and keeps the choices a refused save leaves.
 *
 * @param {EditSource} source - What is edited. Its `code` is read each time it is used, so a getter follows the ticket
 *   the drawer shows.
 * @returns {{
 *   state: import('vue').Ref<string>,
 *   asking: import('vue').Ref<boolean>,
 *   base: import('vue').Ref<{ hash: string, value: string }>,
 *   theirs: import('vue').ComputedRef<string>,
 *   start: () => void,
 *   save: (value: string, said: string) => Promise<boolean>,
 *   settled: () => Promise<unknown>,
 *   isSaving: import('vue').Ref<boolean>,
 *   keepMine: (value: string, said: string) => Promise<boolean>,
 *   takeTheirs: () => void,
 *   copyMine: (value: string) => Promise<boolean>,
 *   confirmDiscard: () => Promise<boolean>,
 *   reload: (draft: string) => Promise<string | null>,
 *   finish: () => void,
 * }} The state (idle, editing, changed when the file changed on disk under an open edit, conflict when the save
 *   was refused, or deleted when the caller sets it because the file is gone), whether one of the session's confirms is open (focus moving into it is not the edit being left), the hash and text the edit began from, the version on disk, the function that starts an edit, the
 *   function that saves a value and resolves whether it saved (a second call waits on the save in flight), the function
 *   that resolves once the save in flight has settled, whether one is in flight, the function that saves over the file's newer version (or, in
 *   the deleted state, writes the file again), the
 *   function that ends the edit and takes the version on disk, the function that ends the edit once it is on the
 *   clipboard and resolves whether it is (the clipboard is out of reach on a page that is not a secure context, and
 *   then the edit stays open), the function that resolves true when the user confirms that the changed edit is to be
 *   dropped, the function that starts again from the version on disk after asking when the edit holds changes and
 *   resolves the new text (null when the user keeps the edit), and the function that ends the edit.
 */
export const useEditSession = (source) => {
  const { lastEvent } = useLiveUpdates();
  const { ask } = useConfirmDialog();
  const { copy } = useClipboard();

  const state = ref('idle');
  const asking = ref(false);
  const base = ref({ hash: '', value: '' });
  let conflict = null;
  // The save in flight, which a second Save, Enter or blur waits on instead of sending the same edit again.
  let saving = null;
  const isSaving = ref(false);

  // The version on disk, which the drawer shows once it has fetched the ticket again.
  const theirs = computed(() => source.read().value);

  watch(lastEvent, async (event) => {
    const { code } = source;
    if (!code || state.value !== 'editing' || !event || event.code !== code || event.hash === base.value.hash) return;
    if (await source.isOwn(event.code, event.hash)) return;
    if (state.value === 'editing') state.value = 'changed';
  });

  // Another field changed from the drawer is this board's own write and moves the starting hash along with it.
  watch(
    () => source.read().hash,
    async (hash) => {
      const { code } = source;
      if (!code || state.value !== 'editing' || hash === base.value.hash) return;
      if ((await source.isOwn(code, hash)) && source.read().value === base.value.value) base.value.hash = hash;
    },
  );

  const start = () => {
    base.value = source.read();
    state.value = 'editing';
  };

  const finish = () => {
    state.value = 'idle';
    conflict = null;
  };

  const send = async (value, said, isForced, isGone) => {
    if (!isForced && value === base.value.value) {
      finish();
      return true;
    }
    const result = await source.save(value, base.value.hash, said, isGone);
    if (result.saved) {
      finish();
      return true;
    }
    if (result.conflict) {
      conflict = result.conflict;
      state.value = 'conflict';
    }
    return false;
  };

  const save = (value, said, isForced = false, isGone = false) => {
    isSaving.value = true;
    saving ??= send(value, said, isForced, isGone).finally(() => {
      saving = null;
      isSaving.value = false;
    });
    return saving;
  };

  // Resolves once the save in flight, if there is one, has settled.
  const settled = () => saving ?? Promise.resolve();

  // Keep mine always writes, since the file can differ from an edit typed back to its starting text. A file that was
  // removed is written again with no hash.
  const keepMine = (value, said) => {
    const isGone = state.value === 'deleted';
    if (isGone) base.value.hash = '';
    else if (conflict) base.value.hash = conflict.hash;
    return save(value, said, true, isGone);
  };

  const takeTheirs = finish;

  // Ends the edit once it is on the clipboard. Resolves whether it is: the clipboard is out of reach on a page that is
  // not a secure context, such as the board opened from another device, and then the edit stays open.
  const copyMine = async (value) => {
    const copied = await copy(value, 'Copied your edit', 'Cannot reach the clipboard, so your edit stays open');
    if (copied) takeTheirs();
    return copied;
  };

  // Asks through the confirm dialog and marks the session as asking until the user answers, so the edit's blur handler
  // can tell focus moving into the dialog from the edit being left.
  const confirm = async (options) => {
    asking.value = true;
    try {
      return await ask(options);
    } finally {
      asking.value = false;
    }
  };

  // Resolves true when the user confirms that the changed edit is to be dropped.
  const confirmDiscard = () =>
    confirm({
      title: 'Discard your changes?',
      message: source.discardMessage ?? `Your edit of the ${source.name} is not saved.`,
      action: 'Discard',
      cancel: 'Keep editing',
    });

  // Starts again from the version on disk, after asking when the edit holds changes. Resolves the new text, or null
  // when the user keeps the edit.
  const reload = async (draft) => {
    if (draft !== base.value.value) {
      const ok = await confirm({
        title: 'Replace your edit with the version on disk?',
        message: source.replaceMessage ?? 'Your changes to this field are lost.',
        action: 'Replace',
      });
      if (!ok) return null;
    }
    start();
    return source.read().value;
  };

  return {
    state,
    asking,
    base,
    theirs,
    start,
    save,
    settled,
    isSaving,
    keepMine,
    takeTheirs,
    copyMine,
    confirmDiscard,
    reload,
    finish,
  };
};
