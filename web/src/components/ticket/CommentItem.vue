<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import Markdown from '@/components/document/Markdown.vue';
import Avatar from '@/components/images/Avatar.vue';
import CommentActions from '@/components/ticket/CommentActions.vue';
import CommentEditor from '@/components/ticket/CommentEditor.vue';
import { useCommentItem } from '@/composables/useCommentItem.js';
import { useComponentElement } from '@/composables/useComponentElement.js';

// One comment: author, time and Markdown body. The viewer's own comment has Edit and Delete under it, and its editor
// takes the body's place while it is edited.
const props = defineProps({
  /** The comment. */
  comment: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Comment>} */ (Object), required: true },
  /** The directory that relative links and images in the comment resolve against. */
  root: { type: String, default: '' },
});

const element = useComponentElement(useTemplateRef('element'));
const { list, canChange, editedAt, isEditing, open, close } = useCommentItem(props, element);
</script>

<template>
  <Grid ref="element" :data-id="comment.id" data-component="CommentItem" gap="default" template="auto minmax(0, 1fr)">
    <Avatar :handle="comment.author" size="large" />
    <Flex direction="column" gap="x-small">
      <Flex align="baseline" class="comment-item-byline" gap="small" wrap>
        <strong class="comment-item-author">{{ comment.author }}</strong>
        <RelativeTime :iso="comment.created" class="comment-item-time" />
        <Block v-if="editedAt" :title="editedAt" class="comment-item-edited" tag="span">edited</Block>
      </Flex>
      <CommentEditor
        v-if="isEditing"
        :code="list.code"
        :comment="comment"
        :root="root"
        :writes="list.writes"
        @close="close"
      />
      <template v-else>
        <Markdown :path="comment.path" :root="root" :source="comment.body" captions mentions size="small" />
        <CommentActions v-if="canChange" :comment="comment" @delete="list.remove(comment)" @edit="open" />
      </template>
    </Flex>
  </Grid>
</template>

<style scoped>
.comment-item-byline {
  font-size: var(--fs-md);
}
.comment-item-author {
  font-weight: 600;
}
.comment-item-time,
.comment-item-edited {
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
</style>
