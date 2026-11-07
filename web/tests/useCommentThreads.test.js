import { describe, expect, it } from 'vitest';
import { useCommentThreads } from '@/composables/useCommentThreads.js';
import { useItems } from '@/composables/useItems.js';

const rowsOf = (items) => useItems({ items, itemTitle: 'body', itemValue: 'id' });

describe('useCommentThreads', () => {
  it('puts a reply under the comment it answers', () => {
    const rows = rowsOf([
      { id: 'c1', body: 'a' },
      { id: 'c2', body: 'b', reply_to: 'c1' },
      { id: 'c3', body: 'c' },
    ]);
    const { threads } = useCommentThreads(rows);
    expect(threads.value.map((t) => t.comment.value)).toEqual(['c1', 'c3']);
    expect(threads.value[0].replies.map((r) => r.value)).toEqual(['c2']);
  });

  it('keeps a reply to a reply under the top comment', () => {
    const rows = rowsOf([
      { id: 'c1', body: 'a' },
      { id: 'c2', body: 'b', reply_to: 'c1' },
      { id: 'c3', body: 'c', reply_to: 'c2' },
    ]);
    const { threads } = useCommentThreads(rows);
    expect(threads.value).toHaveLength(1);
    expect(threads.value[0].replies.map((r) => r.value)).toEqual(['c2', 'c3']);
  });

  it('treats a reply to a missing comment as a top comment and survives a cycle', () => {
    const rows = rowsOf([
      { id: 'c1', body: 'a', reply_to: 'gone' },
      { id: 'c2', body: 'b', reply_to: 'c3' },
      { id: 'c3', body: 'c', reply_to: 'c2' },
    ]);
    const { threads } = useCommentThreads(rows);
    expect(threads.value[0].comment.value).toBe('c1');
    expect(threads.value.length).toBeGreaterThanOrEqual(1);
  });

  it('keeps the original comment as raw', () => {
    const raw = { id: 'c1', body: 'a' };
    const { threads } = useCommentThreads(rowsOf([raw]));
    expect(threads.value[0].comment.raw).toBe(raw);
  });
});
