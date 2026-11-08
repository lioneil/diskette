import { computed, ref, watch } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

// The name of each field in a confirm.
const NAMES = { title: 'title', body: 'description' };

/**
 * Provides one open edit of a ticket's title or body. It remembers the hash and text the edit began from, notices
 * when the file changes on disk meanwhile, and keeps the choices a refused save leaves.
 *
 * @param {() => import('@/api/tickets.js').Detail} ticket - Returns the ticket the drawer shows.
 * @param {'title' | 'body'} field - The field being edited.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The ticket store.
 * @returns {{
 *   state: import('vue').Ref<string>,
 *   asking: import('vue').Ref<boolean>,
 *   base: import('vue').Ref<{ hash: string, value: string }>,
 *   theirs: import('vue').ComputedRef<string>,
 *   start: () => void,
 *   save: (value: string, said: string) => Promise<boolean>,
 *   settled: () => Promise<unknown>,
 *   keepMine: (value: string, said: string) => Promise<boolean>,
 *   takeTheirs: () => void,
 *   copyMine: (value: string) => Promise<boolean>,
 *   confirmDiscard: () => Promise<boolean>,
 *   reload: (draft: string) => Promise<string | null>,
 *   finish: () => void,
 * }} The state (idle, editing, changed when the file changed on disk under an open edit, or conflict when the save
 *   was refused), whether one of the session's confirms is open (focus moving into it is not the edit being left), the hash and text the edit began from, the version on disk, the function that starts an edit, the
 *   function that saves a value and resolves whether it saved (a second call waits on the save in flight), the function
 *   that resolves once the save in flight has settled, the function that saves over the file's newer version, the
 *   function that ends the edit and takes the version on disk, the function that ends the edit once it is on the
 *   clipboard and resolves whether it is (the clipboard is out of reach on a page that is not a secure context, and
 *   then the edit stays open), the function that resolves true when the user confirms that the changed edit is to be
 *   dropped, the function that starts again from the version on disk after asking when the edit holds changes and
 *   resolves the new text (null when the user keeps the edit), and the function that ends the edit.
 */
export const useEditSession = (ticket, field, writes) => {
  const { lastEvent } = useLiveUpdates();
  const { ask } = useConfirmDialog();
  const { copy } = useClipboard();

  const state = ref('idle');
  const asking = ref(false);
  const base = ref({ hash: '', value: '' });
  let conflict = null;
  // The save in flight, which a second Save, Enter or blur waits on instead of sending the same edit again.
  let saving = null;

  const snapshot = () => ({ hash: ticket().hash, value: ticket()[field] });
  // The version on disk, which the drawer shows once it has fetched the ticket again.
  const theirs = computed(() => ticket()[field]);

  watch(lastEvent, async (event) => {
    if (state.value !== 'editing' || !event || event.code !== ticket().code || event.hash === base.value.hash) return;
    if (await writes.isOwn(event.code, event.hash)) return;
    if (state.value === 'editing') state.value = 'changed';
  });

  // Another field changed from the drawer is this board's own write and moves the starting hash along with it.
  watch(
    () => ticket().hash,
    async (hash) => {
      if (state.value !== 'editing' || hash === base.value.hash) return;
      if ((await writes.isOwn(ticket().code, hash)) && ticket()[field] === base.value.value) base.value.hash = hash;
    },
  );

  const start = () => {
    base.value = snapshot();
    state.value = 'editing';
  };

  const finish = () => {
    state.value = 'idle';
    conflict = null;
  };

  const send = async (value, said) => {
    if (value === base.value.value) {
      finish();
      return true;
    }
    const result = await writes.saveEdit(ticket().code, { [field]: value }, base.value.hash, said);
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

  const save = (value, said) => {
    saving ??= send(value, said).finally(() => {
      saving = null;
    });
    return saving;
  };

  // Resolves once the save in flight, if there is one, has settled.
  const settled = () => saving ?? Promise.resolve();

  const keepMine = (value, said) => {
    if (conflict) base.value.hash = conflict.hash;
    return save(value, said);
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
      message: `Your edit of the ${NAMES[field]} is not saved.`,
      action: 'Discard',
      cancel: 'Keep editing',
    });

  // Starts again from the version on disk, after asking when the edit holds changes. Resolves the new text, or null
  // when the user keeps the edit.
  const reload = async (draft) => {
    if (draft !== base.value.value) {
      const ok = await confirm({
        title: 'Replace your edit with the version on disk?',
        message: 'Your changes to this field are lost.',
        action: 'Replace',
      });
      if (!ok) return null;
    }
    start();
    return ticket()[field];
  };

  return {
    state,
    asking,
    base,
    theirs,
    start,
    save,
    settled,
    keepMine,
    takeTheirs,
    copyMine,
    confirmDiscard,
    reload,
    finish,
  };
};
