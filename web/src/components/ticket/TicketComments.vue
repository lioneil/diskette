<script setup>
import { computed } from 'vue'
import IconInfo from '@/components/icons/IconInfo.vue'
import CommentItem from './CommentItem.vue'

// The comments in the order the API gives them. A reply sits under the comment it answers; a reply
// to a reply sits under the same top comment, so threads stay one level deep.
const props = defineProps({
  code: { type: String, required: true },
  comments: { type: Array, required: true },
  root: { type: String, default: '' },
})

const threads = computed(() => {
  const byId = new Map(props.comments.map((c) => [c.id, c]))
  const topOf = (c) => {
    const seen = new Set()
    while (c.reply_to && byId.has(c.reply_to) && !seen.has(c.id)) {
      seen.add(c.id)
      c = byId.get(c.reply_to)
    }
    return c.id
  }
  return props.comments
    .filter((c) => topOf(c) === c.id)
    .map((c) => ({ comment: c, replies: props.comments.filter((r) => r.id !== c.id && topOf(r) === c.id) }))
})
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
