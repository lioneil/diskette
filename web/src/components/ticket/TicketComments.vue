<script setup>
import { computed } from 'vue'
import Icon from '../icons/Icon.vue'
import Avatar from '../controls/Avatar.vue'
import Markdown from '../controls/Markdown.vue'
import { relativeTime, formatDate } from '../../lib/dates.js'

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
    <div v-for="t in threads" :key="t.comment.id" class="dk-comment" :data-id="t.comment.id">
      <Avatar :handle="t.comment.author" />
      <div>
        <div class="who">
          <b>{{ t.comment.author }}</b>
          <time :datetime="t.comment.created" :title="formatDate(t.comment.created)">{{ relativeTime(t.comment.created) }}</time>
        </div>
        <Markdown :source="t.comment.body" :path="t.comment.path" :root="root" />
      </div>
      <div v-if="t.replies.length" class="dk-replies">
        <div v-for="r in t.replies" :key="r.id" class="dk-comment" :data-id="r.id">
          <Avatar :handle="r.author" />
          <div>
            <div class="who">
              <b>{{ r.author }}</b>
              <time :datetime="r.created" :title="formatDate(r.created)">{{ relativeTime(r.created) }}</time>
            </div>
            <Markdown :source="r.body" :path="r.path" :root="root" />
          </div>
        </div>
      </div>
    </div>
  </div>
  <p v-else class="info-note dk-cli-hint">
    <Icon name="info" /><span>No comments yet. Add one with <code>diskette comment {{ code }} "…"</code>.</span>
  </p>
</template>
