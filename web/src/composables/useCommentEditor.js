import { nextTick, onScopeDispose, ref } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useEditGuard } from '@/composables/useEditGuard.js';
import { useEditSession } from '@/composables/useEditSession.js';

// Said in place of the client's message when the request never reached the server.
const UNREACHABLE = 'The board cannot reach Diskette. Your text is kept: try again once it is running.';

/**
 * Provides one open comment editor: posting a new comment or saving an open one, the failure it shows, the choices a
 * newer version on disk leaves, and the question before typed text is dropped.
 *
 * @param {object} props - The editor's props.
 * @param {string} props.code - The ticket's code.
 * @param {ReturnType<typeof import('@/composables/useCommentWrites.js').useCommentWrites>} props.writes - The comment
 *   writes.
 * @param {import('@/api/tickets.js').Comment | null} [props.comment] - The comment being edited, or null for a new one.
 * @param {import('vue').Ref<{ focus: (at?: 'start' | null) => Promise<void>, text: () => string, isChanged: () => boolean, keepImages: () => void } | null>} editor - The Markdown editor.
 * @param {() => void} onClose - Called once the editor is done with its text.
 * @returns {{
 *   session: ReturnType<typeof import('@/composables/useEditSession.js').useEditSession>,
 *   failure: import('vue').Ref<{ title: string, body: string } | null>,
 *   isSending: import('vue').Ref<boolean>,
 *   focus: () => void,
 *   save: () => void,
 *   cancel: () => Promise<void>,
 *   keep: () => void,
 *   take: () => void,
 *   copy: () => Promise<void>,
 * }} The edit session, what the last refused post or save says (null when none was refused), whether a post or a save is
 *   being sent, the function that puts the cursor back in the text, the function that posts or saves the text, the
 *   function that closes after asking when the text changed, and the functions for the three choices of a conflict.
 */
export const useCommentEditor = (props, editor, onClose) => {
  const { announce } = useAnnounce();
  /** @type {import('vue').Ref<{ title: string, body: string } | null>} */
  const failure = ref(null);
  const isSending = ref(false);
  let isClosed = false;

  const session = useEditSession({
    name: 'comment',
    discardMessage: props.comment ? undefined : 'Your comment is not posted.',
    read: () => ({ hash: props.comment?.hash ?? '', value: props.comment?.body ?? '' }),
    save: async (text, hash) => {
      const result = props.comment
        ? await props.writes.save(props.code, props.comment.id, text, hash)
        : await props.writes.post(props.code, text);
      if (result.error) {
        // A refused Keep mine leaves the conflict behind, so only the failure shows.
        session.state.value = 'editing';
        failure.value = {
          title: props.comment ? 'The comment was not saved' : 'The comment was not posted',
          body: result.error.offline ? UNREACHABLE : result.error.message,
        };
      }
      return result;
    },
  });
  session.start();

  useEditGuard(session, () => !isClosed && (editor.value?.isChanged() ?? false));

  // Ends the session and tells the owner, once.
  const close = () => {
    if (isClosed) return;
    isClosed = true;
    session.finish();
    onClose();
  };

  // Puts the cursor back where it was in the text.
  const focus = () => {
    editor.value?.focus(null);
  };

  // One send at a time, so two fast presses make one comment. A refusal returns the cursor to the text: the button that
  // was pressed may be off now, and a letter typed with the focus on the page or on a button runs a shortcut.
  const send = async (request) => {
    if (isSending.value) return;
    isSending.value = true;
    failure.value = null;
    let isDone;
    try {
      isDone = await request();
    } finally {
      isSending.value = false;
    }
    if (isDone) {
      editor.value?.keepImages();
      announce(props.comment ? 'Comment saved' : 'Comment posted');
      close();
      return;
    }
    await nextTick();
    focus();
  };

  const save = () => {
    // An edit that changed nothing has nothing to write.
    if (props.comment && !editor.value.isChanged()) close();
    else send(() => session.save(editor.value.text(), ''));
  };

  const cancel = async () => {
    await session.settled();
    if (isClosed) return;
    if (!editor.value?.isChanged() || (await session.confirmDiscard())) close();
  };

  const keep = () => send(() => session.keepMine(editor.value.text(), ''));

  const take = () => {
    session.takeTheirs();
    close();
  };

  const copy = async () => {
    if (await session.copyMine(editor.value.text())) {
      editor.value?.keepImages();
      close();
    }
  };

  onScopeDispose(() => {
    isClosed = true;
  });

  return { session, failure, isSending, focus, save, cancel, keep, take, copy };
};
