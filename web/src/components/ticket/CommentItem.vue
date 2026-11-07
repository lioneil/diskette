<script setup>
import Avatar from '@/components/images/Avatar.vue';
import Markdown from '@/components/document/Markdown.vue';
import { useFormat } from '@/composables/useFormat.js';

// One comment: author, time and Markdown body. The default slot holds the replies under a top comment.
defineProps({
  comment: { type: Object, required: true },
  root: { type: String, default: '' },
});

const { relativeTime, formatDate } = useFormat();
</script>

<template>
  <div class="comment-item" :data-id="comment.id">
    <Avatar :handle="comment.author" />
    <div>
      <div class="who">
        <b>{{ comment.author }}</b>
        <time :datetime="comment.created" :title="formatDate(comment.created)">{{
          relativeTime(comment.created)
        }}</time>
      </div>
      <Markdown :source="comment.body" :path="comment.path" :root="root" />
    </div>
    <slot />
  </div>
</template>

<style scoped>
.comment-item {
  display: grid;
  grid-template-columns: 28px 1fr;
  gap: 10px;
}
.comment-item .avatar {
  width: 28px;
  height: 28px;
}
.comment-item .who {
  display: flex;
  font-size: var(--fs-md);
  gap: 6px;
  flex-wrap: wrap;
  align-items: baseline;
}
.comment-item .who b {
  font-weight: 600;
}
.comment-item .who time {
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
.comment-item .markdown {
  margin-top: 2px;
  font-size: var(--fs-md);
}
</style>
