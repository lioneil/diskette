import { computed, ref, watch } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

// The name of each field in a confirm.
const NAMES = { title: 'title', body: 'description' };

// One open edit of a ticket's title or body. It remembers the hash and text the edit began from, notices when the
// file changes on disk meanwhile, and keeps the choices a refused save leaves. ticket returns the ticket the drawer
// shows, field is 'title' or 'body' and writes is the store.
// state is idle, editing, changed (the file changed on disk under an open edit) or conflict (the save was refused).
export const useEditSession = (ticket, field, writes) => {
  const { lastEvent } = useLiveUpdates();
  const { ask } = useConfirmDialog();
  const { copy } = useClipboard();

  const state = ref('idle');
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

  // Resolves true when the user confirms that the changed edit is to be dropped.
  const confirmDiscard = () =>
    ask({
      title: 'Discard your changes?',
      message: `Your edit of the ${NAMES[field]} is not saved.`,
      action: 'Discard',
      cancel: 'Keep editing',
    });

  // Starts again from the version on disk, after asking when the edit holds changes. Resolves the new text, or null
  // when the user keeps the edit.
  const reload = async (draft) => {
    if (draft !== base.value.value) {
      const ok = await ask({
        title: 'Replace your edit with the version on disk?',
        message: 'Your changes to this field are lost.',
        action: 'Replace',
      });
      if (!ok) return null;
    }
    start();
    return ticket()[field];
  };

  return { state, base, theirs, start, save, settled, keepMine, takeTheirs, copyMine, confirmDiscard, reload, finish };
};
