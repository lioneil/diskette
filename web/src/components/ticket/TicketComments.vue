<script setup>
import CliHint from './CliHint.vue';
import CommentItem from './CommentItem.vue';
import { useCommentThreads } from '@/composables/useCommentThreads.js';
import { useItems } from '@/composables/useItems.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

const props = defineProps(
  makeItemsProps({
    code: { type: String, required: true },
    /** The ticket's comments, replies included. */
    items: {
      type: /** @type {import('vue').PropType<import('@/api/tickets.js').Comment[]>} */ (Array),
      required: true,
    },
    /** The key of a comment that holds its text. */
    itemTitle: { type: String, default: 'body' },
    /** The key of a comment that identifies it. */
    itemValue: { type: String, default: 'id' },
    root: { type: String, default: '' },
  }),
);

const { threads } = useCommentThreads(useItems(props));
</script>

<template>
  <div v-if="threads.length" class="ticket-comments-thread">
    <CommentItem v-for="t in threads" :key="t.comment.value" :comment="t.comment.raw" :root="root">
      <div v-if="t.replies.length" class="ticket-comments-replies">
        <CommentItem v-for="r in t.replies" :key="r.value" :comment="r.raw" :root="root" />
      </div>
    </CommentItem>
  </div>
  <CliHint v-else
    >No comments yet. Add one with <code>diskette comment {{ code }} "…"</code>.</CliHint
  >
</template>

<style scoped>
.ticket-comments-thread {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ticket-comments-replies {
  grid-column: 2;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 12px;
  padding-left: 12px;
  border-left: 2px solid var(--border);
}
</style>
