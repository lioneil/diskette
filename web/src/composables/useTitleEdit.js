import { ref, watch } from 'vue';
import { useEditGuard } from '@/composables/useEditGuard.js';
import { useEditSession } from '@/composables/useEditSession.js';
import { useMeta } from '@/composables/useMeta.js';

// The inline edit of the open ticket's title. ticket returns the ticket the drawer shows and writes is the store.
export function useTitleEdit(ticket, writes) {
  const { canWrite } = useMeta();
  const session = useEditSession(ticket, 'title', writes);
  const editing = ref(false);
  const draft = ref('');
  const error = ref('');

  useEditGuard(session, () => editing.value && draft.value.trim() !== session.base.value.value);

  function begin() {
    if (!canWrite.value || editing.value) return;
    draft.value = ticket().title;
    error.value = '';
    session.start();
    editing.value = true;
  }

  function cancel() {
    session.finish();
    editing.value = false;
    error.value = '';
  }

  // Saves the draft. A refused save leaves the edit open under its notice, which has the choices.
  async function commit() {
    if (!editing.value || session.state.value === 'conflict') return;
    const title = draft.value.trim();
    if (!title) {
      error.value = 'A ticket needs a title';
      return;
    }
    error.value = '';
    if (await session.save(title, `Renamed ${ticket().code}`)) editing.value = false;
  }

  // Focus moving into the notice is a choice from it and saves nothing.
  function leave(event) {
    if (!event.relatedTarget?.closest('.dk-notice')) commit();
  }

  async function keep() {
    if (await session.keepMine(draft.value.trim(), `Renamed ${ticket().code}`)) editing.value = false;
  }

  function take() {
    session.takeTheirs();
    editing.value = false;
  }

  async function copyMine() {
    if (await session.copyMine(draft.value)) editing.value = false;
  }

  async function reload() {
    const text = await session.reload(draft.value);
    if (text !== null) draft.value = text;
  }

  watch(() => ticket().code, cancel);

  return { editing, draft, error, session, begin, commit, cancel, leave, keep, take, copyMine, reload };
}
