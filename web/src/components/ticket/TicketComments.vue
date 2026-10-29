<script setup>
import IconInfo from '@/components/icons/IconInfo.vue'
import CommentItem from './CommentItem.vue'
import { useCommentThreads } from '@/composables/useCommentThreads.js'

const props = defineProps({
  code: { type: String, required: true },
  comments: { type: Array, required: true },
  root: { type: String, default: '' },
})

const { threads } = useCommentThreads(() => props.comments)
</script>

<template>
  <div v-if="threads.length" class="dk-thread">
    <CommentItem v-for="t in threads" :key="t.comment.id" :comment="t.comment" :root="root">
      <div v-if="t.replies.length" class="dk-replies">
        <CommentItem v-for="r in t.replies" :key="r.id" :comment="r" :root="root" />
      </div>
    </CommentItem>
  </div>
  <p v-else class="info-note dk-cli-hint">
    <IconInfo /><span>No comments yet. Add one with <code>diskette comment {{ code }} "…"</code>.</span>
  </p>
</template>
