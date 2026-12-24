<script setup>
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import Markdown from '@/components/document/Markdown.vue';
import Avatar from '@/components/images/Avatar.vue';

// One comment: author, time and Markdown body. The default slot holds the replies under a top comment.
defineProps({
  /** The comment: `id`, `author`, `created`, `body` and `path`. */
  comment: { type: Object, required: true },
  /** The directory that relative links and images in the comment resolve against. */
  root: { type: String, default: '' },
});
</script>

<template>
  <Grid :data-id="comment.id" data-component="CommentItem" gap="default" template="auto minmax(0, 1fr)">
    <Avatar :handle="comment.author" size="large" />
    <Flex direction="column" gap="x-small">
      <Flex align="baseline" class="comment-item-byline" gap="small" wrap>
        <strong class="comment-item-author">{{ comment.author }}</strong>
        <RelativeTime :iso="comment.created" class="comment-item-time" />
      </Flex>
      <Markdown :path="comment.path" :root="root" :source="comment.body" size="small" />
    </Flex>
    <slot />
  </Grid>
</template>

<style scoped>
.comment-item-byline {
  font-size: var(--fs-md);
}
.comment-item-author {
  font-weight: 600;
}
.comment-item-time {
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
</style>
