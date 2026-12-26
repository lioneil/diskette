import { ref, watch } from 'vue';
import { useEditGuard } from '@/composables/useEditGuard.js';
import { useEditSession } from '@/composables/useEditSession.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSingleLine } from '@/composables/useSingleLine.js';

/**
 * Provides the inline edit of the open ticket's title.
 *
 * @param {() => import('@/api/tickets.js').Detail} ticket - Returns the ticket the drawer shows.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The ticket store.
 * @returns {{
 *   isEditing: import('vue').Ref<boolean>,
 *   draft: import('vue').Ref<string>,
 *   error: import('vue').Ref<string>,
 *   session: ReturnType<typeof import('@/composables/useEditSession.js').useEditSession>,
 *   begin: () => void,
 *   commit: () => Promise<void>,
 *   cancel: () => void,
 *   beforeInput: (event: globalThis.InputEvent) => void,
 *   leave: (event: globalThis.FocusEvent) => void,
 *   keep: () => Promise<void>,
 *   take: () => void,
 *   copyMine: () => Promise<void>,
 *   reload: () => Promise<void>,
 * }} Whether the title is being edited, the draft text, the refusal of the draft, the edit session, the function that
 *   starts the edit, the function that saves the draft (a refused save leaves the edit open under its notice, which has
 *   the choices), the function that cancels the edit, the `beforeinput` handler (Enter saves, pasted line breaks become spaces), the blur handler (focus moving into the notice is a choice from
 *   it and saves nothing), and the functions that save the draft over the file's newer version, take the version on
 *   disk, copy the draft to the clipboard and start again from the version on disk.
 */
export const useTitleEdit = (ticket, writes) => {
  const { canWrite } = useMeta();
  const session = useEditSession({
    name: 'title',
    read: () => ({ hash: ticket().hash, value: ticket().title }),
    save: (title, hash, said) => writes.saveEdit(ticket().code, { title }, hash, said),
    get code() {
      return ticket().code;
    },
    isOwn: (code, hash) => writes.isOwn(code, hash),
  });
  const isEditing = ref(false);
  const draft = ref('');
  const error = ref('');

  useEditGuard(session, () => isEditing.value && draft.value.trim() !== session.base.value.value);

  const begin = () => {
    if (!canWrite.value || isEditing.value) return;
    draft.value = ticket().title;
    error.value = '';
    session.start();
    isEditing.value = true;
  };

  const cancel = () => {
    session.finish();
    isEditing.value = false;
    error.value = '';
  };

  // Saves the draft. A refused save leaves the edit open under its notice, which has the choices.
  const commit = async () => {
    if (!isEditing.value || session.state.value === 'conflict') return;
    const title = draft.value.trim();
    if (!title) {
      error.value = 'Title is required';
      return;
    }
    error.value = '';
    if (await session.save(title, `Renamed ${ticket().code}`)) isEditing.value = false;
  };

  // Focus moving into the notice, or into a confirm the notice opened, is a choice from it and saves nothing.
  const leave = (event) => {
    if (session.asking.value) return;
    if (!event.relatedTarget?.closest('.conflict-notice')) commit();
  };

  const keep = async () => {
    if (await session.keepMine(draft.value.trim(), `Renamed ${ticket().code}`)) isEditing.value = false;
  };

  const take = () => {
    session.takeTheirs();
    isEditing.value = false;
  };

  const copyMine = async () => {
    if (await session.copyMine(draft.value)) isEditing.value = false;
  };

  const reload = async () => {
    const text = await session.reload(draft.value);
    if (text !== null) draft.value = text;
  };

  watch(() => ticket().code, cancel);

  // A title is one line of text: Enter saves it, and a pasted line break becomes a space.
  const { beforeInput } = useSingleLine(commit);

  return { isEditing, draft, error, session, begin, commit, cancel, beforeInput, leave, keep, take, copyMine, reload };
};
