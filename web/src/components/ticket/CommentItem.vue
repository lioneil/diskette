<script setup>
import Avatar from '@/components/controls/Avatar.vue'
import Markdown from '@/components/document/Markdown.vue'
import { useFormat } from '@/composables/useFormat.js'

// One comment: author, time and Markdown body. The default slot holds the replies under a top comment.
defineProps({
  comment: { type: Object, required: true },
  root: { type: String, default: '' },
})

const { relativeTime, formatDate } = useFormat()
</script>

<template>
  <div class="dk-comment" :data-id="comment.id">
    <Avatar :handle="comment.author" />
    <div>
      <div class="who">
        <b>{{ comment.author }}</b>
        <time :datetime="comment.created" :title="formatDate(comment.created)">{{ relativeTime(comment.created) }}</time>
      </div>
      <Markdown :source="comment.body" :path="comment.path" :root="root" />
    </div>
    <slot />
  </div>
</template>
