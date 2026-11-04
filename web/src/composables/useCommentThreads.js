import { computed } from 'vue';

/**
 * Groups comments into threads, in the order the API gives them. A reply sits under the comment it answers; a reply to
 * a reply sits under the same top comment, so threads stay one level deep.
 *
 * @param {() => import('@/api/tickets.js').Comment[]} comments - Returns the comments.
 * @returns {{
 *   threads: import('vue').ComputedRef<{ comment: import('@/api/tickets.js').Comment, replies: import('@/api/tickets.js').Comment[] }[]>,
 * }} The threads, each a top comment with its replies.
 */
export const useCommentThreads = (comments) => {
  const threads = computed(() => {
    const list = comments();
    const byId = new Map(list.map((c) => [c.id, c]));
    const topOf = (c) => {
      const seen = new Set();
      while (c.reply_to && byId.has(c.reply_to) && !seen.has(c.id)) {
        seen.add(c.id);
        c = byId.get(c.reply_to);
      }
      return c.id;
    };
    return list
      .filter((c) => topOf(c) === c.id)
      .map((c) => ({ comment: c, replies: list.filter((r) => r.id !== c.id && topOf(r) === c.id) }));
  });
  return { threads };
};
