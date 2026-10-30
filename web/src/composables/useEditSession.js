import { computed, ref, watch } from 'vue';
import { useConfirm } from '@/composables/useConfirm.js';
import { useCopy } from '@/composables/useCopy.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

// One open edit of a ticket's title or body. It remembers the hash and text the edit began from, notices when the
// file changes on disk meanwhile, and keeps the choices a refused save leaves. ticket returns the ticket the drawer
// shows, field is 'title' or 'body' and writes is the store.
// state is idle, editing, changed (the file changed on disk under an open edit) or conflict (the save was refused).
export function useEditSession(ticket, field, writes) {
  const { lastEvent } = useLiveUpdates();
  const { ask } = useConfirm();
  const { copy } = useCopy();

  const state = ref('idle');
  const base = ref({ hash: '', value: '' });
  let conflict = null;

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

  function start() {
    base.value = snapshot();
    state.value = 'editing';
  }

  function finish() {
    state.value = 'idle';
    conflict = null;
  }

  async function save(value, said) {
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
  }

  function keepMine(value, said) {
    if (conflict) base.value.hash = conflict.hash;
    return save(value, said);
  }

  const takeTheirs = finish;

  async function copyMine(value) {
    await copy(value, 'Copied your edit');
    takeTheirs();
  }

  // Starts again from the version on disk, after asking when the edit holds changes. Resolves the new text, or null
  // when the user keeps the edit.
  async function reload(draft) {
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
  }

  return { state, base, theirs, start, save, keepMine, takeTheirs, copyMine, reload, finish };
}
