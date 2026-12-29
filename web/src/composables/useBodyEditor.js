import { nextTick, ref, watch } from 'vue';
import { useEditGuard } from '@/composables/useEditGuard.js';
import { useEditSession } from '@/composables/useEditSession.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * Provides the edit of the open ticket's description: opening the Markdown editor in its place, the edit session and
 * the choices a change on disk leaves. Only a save writes.
 *
 * @param {() => import('@/api/tickets.js').Detail} ticket - Returns the ticket the drawer shows.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The ticket store.
 * @param {object} elements - The elements the description works in.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | null>} elements.area - The element around the description,
 *   the element of a component.
 * @param {import('vue').Ref<{
 *   focus: (at?: 'start' | null) => Promise<void>,
 *   text: () => string,
 *   isChanged: () => boolean,
 *   fill: (value: string) => Promise<void>,
 *   keepImages: () => void,
 * } | null>} elements.editor - The Markdown editor, while it is open.
 * @param {import('vue').Ref<globalThis.HTMLElement | null>} elements.scroller - The drawer body, whose scroll position
 *   is kept when the editor opens.
 * @returns {{
 *   isEditing: import('vue').Ref<boolean>,
 *   sourceHeight: import('vue').Ref<number | undefined>,
 *   session: ReturnType<typeof import('@/composables/useEditSession.js').useEditSession>,
 *   open: () => Promise<void>,
 *   edit: () => void,
 *   save: (text: string) => Promise<void>,
 *   discard: () => Promise<void>,
 *   keep: () => Promise<void>,
 *   take: () => void,
 *   copy: () => Promise<void>,
 *   reload: () => Promise<void>,
 * }} Whether the editor is open, the height of the text it opened from in px (undefined when there was none to
 *   measure), the edit session, the function that opens the editor, the description key that opens it or puts the cursor
 *   back in it, the function that saves the text, the function that discards after asking when the text changed, the
 *   function that keeps this edit over the changed file, the function that takes the file's version, the function that
 *   copies this edit and closes, and the function that starts again from the version on disk.
 */
export const useBodyEditor = (ticket, writes, { area, editor, scroller }) => {
  const { canWrite } = useMeta();
  const session = useEditSession({
    name: 'description',
    read: () => ({ hash: ticket().hash, value: ticket().body }),
    save: (body, hash, said) => writes.saveEdit(ticket().code, { body }, hash, said),
    get code() {
      return ticket().code;
    },
    isOwn: (code, hash) => writes.isOwn(code, hash),
  });

  const isEditing = ref(false);
  /** @type {import('vue').Ref<number | undefined>} */
  const sourceHeight = ref(undefined);
  let opening = false;

  useEditGuard(session, () => isEditing.value && (editor.value?.isChanged() ?? false));

  // The control that opens the editor: the Edit button, or the empty line when the description is empty.
  const opener = () =>
    /** @type {globalThis.HTMLElement | null | undefined} */ (
      area.value?.querySelector('.body-editor-edit, .body-editor-empty')
    );

  // A change on disk that empties or fills the description replaces that control, so its focus moves to the new one.
  watch(
    () => [ticket().code, !ticket().body?.trim()],
    async ([code, isEmpty], [wasCode, wasEmpty]) => {
      if (code !== wasCode || isEmpty === wasEmpty || !opener()?.contains(document.activeElement)) return;
      await nextTick();
      opener()?.focus({ preventScroll: true });
    },
  );

  const open = async () => {
    if (!canWrite.value || isEditing.value || opening) return;
    opening = true;
    const top = scroller.value?.scrollTop ?? 0;
    try {
      // Loaded before the editor shows, so its frame never stands empty while the chunk is fetched.
      await import('@/composables/useEditorKit.js');
      const read = area.value?.querySelector('.body-editor-editable')?.getBoundingClientRect().height;
      sourceHeight.value = read || undefined;
      session.start();
      isEditing.value = true;
      await nextTick();
      // Resolves once the editor's text is in place, which the scroll position has to wait for.
      await editor.value?.focus();
      if (scroller.value) scroller.value.scrollTop = top;
    } finally {
      opening = false;
    }
  };

  const close = async () => {
    session.finish();
    isEditing.value = false;
    await nextTick();
    opener()?.focus({ preventScroll: true });
  };

  // The description key: brings the description into view and opens its editor, or puts the cursor back in it.
  const edit = () => {
    area.value?.scrollIntoView({ block: 'nearest' });
    if (isEditing.value) editor.value?.focus();
    else open();
  };

  // The images of the text that was saved or copied stay; closing removes the others the edit added.
  const keepAndClose = () => {
    editor.value?.keepImages();
    return close();
  };

  // Sends the edit and closes once it is saved. A refusal returns the cursor to the text: the button that was pressed may
  // be off or gone by then, and a letter typed with the focus on the page or on a button runs a shortcut. A field that
  // took the focus while the save ran keeps it.
  const send = async (request) => {
    if (await request()) {
      keepAndClose();
      return;
    }
    await nextTick();
    const { activeElement, body } = document;
    if (activeElement === body || area.value?.contains(activeElement)) editor.value?.focus(null);
  };

  const save = async (text) => {
    if (!editor.value.isChanged()) {
      close();
      return;
    }
    await send(() => session.save(text, `Saved the description of ${ticket().code}`));
  };

  const discard = async () => {
    // A save in flight answers first, and one that went through leaves nothing to ask about.
    await session.settled();
    if (!isEditing.value) return;
    if (!editor.value?.isChanged()) {
      close();
      return;
    }
    if (await session.confirmDiscard()) close();
  };

  const keep = () => send(() => session.keepMine(editor.value.text(), `Saved the description of ${ticket().code}`));

  const take = () => {
    session.takeTheirs();
    close();
  };

  const copy = async () => {
    if (await session.copyMine(editor.value.text())) keepAndClose();
  };

  const reload = async () => {
    const fresh = await session.reload(editor.value.text());
    if (fresh === null) return;
    await editor.value?.fill(fresh);
    // The Reload button goes with its notice.
    editor.value?.focus(null);
  };

  watch(
    () => ticket().code,
    () => {
      if (!isEditing.value) return;
      session.finish();
      isEditing.value = false;
    },
  );

  return { isEditing, sourceHeight, session, open, edit, save, discard, keep, take, copy, reload };
};
