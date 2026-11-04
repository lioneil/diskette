<script setup>
import CliHint from './CliHint.vue';
import CommentItem from './CommentItem.vue';
import { useCommentThreads } from '@/composables/useCommentThreads.js';

const props = defineProps({
  code: { type: String, required: true },
  comments: {
    type: /** @type {import('vue').PropType<import('@/api/tickets.js').Comment[]>} */ (Array),
    required: true,
  },
  root: { type: String, default: '' },
});

const { threads } = useCommentThreads(() => props.comments);
</script>

<template>
  <div v-if="threads.length" class="dk-thread">
    <CommentItem v-for="t in threads" :key="t.comment.id" :comment="t.comment" :root="root">
      <div v-if="t.replies.length" class="dk-replies">
        <CommentItem v-for="r in t.replies" :key="r.id" :comment="r" :root="root" />
      </div>
    </CommentItem>
  </div>
  <CliHint v-else
    >No comments yet. Add one with <code>diskette comment {{ code }} "…"</code>.</CliHint
  >
</template>

<style scoped>
.dk-thread {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.dk-replies {
  grid-column: 2;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 12px;
  padding-left: 12px;
  border-left: 2px solid var(--border);
}
</style>
