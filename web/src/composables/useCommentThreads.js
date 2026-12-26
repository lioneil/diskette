import { computed, toValue } from 'vue';

/**
 * Groups comment rows into threads, ordered by the date of their top comments, the newest first unless `order` says
 * oldest. A row's identity is its `value` and the comment it answers is `raw.reply_to`. A reply sits under the comment
 * it answers; a reply to a reply sits under the same top comment, so threads stay one level deep. Replies keep the
 * order the rows are given, oldest first.
 *
 * @typedef {{ title: string, value: string, raw: import('@/api/tickets.js').Comment }} CommentRow
 * @param {import('vue').MaybeRefOrGetter<CommentRow[]>} rows - The comment rows, as `useItems` reads them.
 * @param {import('vue').MaybeRefOrGetter<'newest' | 'oldest'>} [order] - Which thread comes first.
 * @returns {{
 *   threads: import('vue').ComputedRef<{ comment: CommentRow, replies: CommentRow[] }[]>,
 * }} The threads, each a top comment row with its reply rows.
 */
export const useCommentThreads = (rows, order = 'newest') => {
  const threads = computed(() => {
    const list = toValue(rows);
    const sign = toValue(order) === 'oldest' ? 1 : -1;
    const byId = new Map(list.map((row) => [row.value, row]));
    const topOf = (row) => {
      const seen = new Set();
      while (row.raw.reply_to && byId.has(row.raw.reply_to) && !seen.has(row.value)) {
        seen.add(row.value);
        row = byId.get(row.raw.reply_to);
      }
      return row.value;
    };
    return list
      .filter((row) => topOf(row) === row.value)
      .map((row) => ({ comment: row, replies: list.filter((r) => r.value !== row.value && topOf(r) === row.value) }))
      .sort((a, b) => sign * (Date.parse(a.comment.raw.created) - Date.parse(b.comment.raw.created)));
  });
  return { threads };
};
