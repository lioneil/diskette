import { addComment, deleteComment, editComment, getTicket } from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';

/**
 * Provides the three writes on the comments of the open ticket. Each puts the server's answer in the open ticket and
 * sets the comment count on its card. A refusal is returned, and the caller shows it.
 *
 * @param {import('vue').Ref<import('@/api/tickets.js').Detail | null>} open - The ref of the ticket the drawer shows.
 * @returns {{
 *   post: (code: string, text: string) => Promise<{ saved?: import('@/api/tickets.js').Comment, error?: import('@/api/client.js').ApiError }>,
 *   save: (code: string, id: string, text: string, hash: string) => Promise<{ saved?: import('@/api/tickets.js').Comment, conflict?: import('@/api/client.js').ApiError, error?: import('@/api/client.js').ApiError }>,
 *   remove: (code: string, id: string) => Promise<{ error?: import('@/api/client.js').ApiError }>,
 * }} The function that adds a comment, the function that saves over the version of a comment with that hash (on a 409
 *   the ticket is fetched again first, so the newer text can be shown), and the function that deletes a comment.
 */
export const useCommentWrites = (open) => {
  const { tickets } = useBoard();

  // Puts the changed comments in the open ticket and their number on its card.
  const settle = (code, change) => {
    if (open.value?.code !== code) return;
    const comments = change(open.value.comments ?? []);
    open.value = { ...open.value, comments };
    tickets.value = tickets.value.map((t) => (t.code === code ? { ...t, ['comment_count']: comments.length } : t));
  };

  const post = async (code, text) => {
    try {
      const saved = await addComment(code, text);
      // A live update can bring the new comment before this answer does.
      settle(code, (list) => [...list.filter((c) => c.id !== saved.id), saved]);
      return { saved };
    } catch (error) {
      return { error };
    }
  };

  const save = async (code, id, text, hash) => {
    try {
      const saved = await editComment(code, id, text, hash);
      settle(code, (list) => list.map((c) => (c.id === id ? saved : c)));
      return { saved };
    } catch (e) {
      if (e.status !== 409) return { error: e };
      try {
        const fresh = await getTicket(code);
        if (open.value?.code === code) open.value = fresh;
      } catch {
        // The next live update brings the newer text.
      }
      return { conflict: e };
    }
  };

  const remove = async (code, id) => {
    try {
      await deleteComment(code, id);
    } catch (error) {
      return { error };
    }
    settle(code, (list) => list.filter((c) => c.id !== id));
    return {};
  };

  return { post, save, remove };
};
