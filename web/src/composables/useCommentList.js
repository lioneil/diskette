import { inject, provide } from 'vue';

const key = Symbol('comment-list');

/**
 * What the list of comments shares with each of its comments.
 *
 * @typedef {object} CommentList
 * @property {string} code - The ticket's code.
 * @property {ReturnType<typeof import('@/composables/useCommentWrites.js').useCommentWrites>} writes - The comment
 *   writes.
 * @property {(comment: import('@/api/tickets.js').Comment) => void} hold - Keeps a comment in the list while its edit
 *   is open, even after its file is gone.
 * @property {(id: string) => void} release - Ends the hold on a comment.
 * @property {(comment: import('@/api/tickets.js').Comment) => Promise<void>} remove - Deletes a comment after asking.
 * @property {() => void} focusComposer - Focuses Add a comment.
 */

/**
 * Shares the list of comments with each comment in it. Given the list, it provides it to the components below; called
 * with none, it returns the one the enclosing list provided.
 *
 * @param {CommentList} [list] - What to provide.
 * @returns {CommentList} The list's shared state.
 */
export const useCommentList = (list) => {
  if (list) {
    provide(key, list);

    return list;
  }

  return /** @type {CommentList} */ (inject(key));
};
