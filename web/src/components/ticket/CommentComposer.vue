<script setup>
import { useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import Avatar from '@/components/images/Avatar.vue';
import CommentEditor from '@/components/ticket/CommentEditor.vue';
import { useCommentComposer } from '@/composables/useCommentComposer.js';
import { useComponentElement } from '@/composables/useComponentElement.js';

// Where a new comment is written: the viewer's avatar beside Add a comment, or beside the editor once it is pressed.
defineProps({
  /** The code of the ticket the comment goes on. */
  code: { type: String, required: true },
  /** The ticket file's path. */
  path: { type: String, default: '' },
  /** The tickets root, such as docs/dev. */
  root: { type: String, default: '' },
  /** The comment writes. */
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useCommentWrites.js').useCommentWrites>>} */ (
      Object
    ),
    required: true,
  },
});

const button = useComponentElement(useTemplateRef('button'));
const editor = useTemplateRef('editor');
const { handle, isOpen, open, close, focus } = useCommentComposer({ button, editor });

defineExpose({ focus });
</script>

<template>
  <Grid data-component="CommentComposer" gap="default" template="auto minmax(0, 1fr)">
    <Avatar :handle="handle" :nobody="!handle" size="large" />
    <CommentEditor
      v-if="isOpen"
      ref="editor"
      :code="code"
      :root="root"
      :ticket-path="path"
      :writes="writes"
      @close="close"
    />
    <Button v-else ref="button" class="comment-composer-open" unstyled @click="open">
      <Sheet border border-color="strong" class="comment-composer-open-surface" rounded="control" tag="span">
        <Flex align="center" class="comment-composer-open-label" gap="none" tag="span">Add a comment</Flex>
      </Sheet>
    </Button>
  </Grid>
</template>

<style scoped>
/* The look of a text field, as tall as the avatar beside it. */
.comment-composer-open {
  align-self: center;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  font: inherit;
  font-size: var(--fs-ui);
  text-align: left;
  cursor: text;
}
.comment-composer-open:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}
.comment-composer-open-surface {
  display: block;
  color: var(--text-dim);
}
.comment-composer-open-label {
  /* With the surface's border, as tall as the avatar beside it. */
  min-height: 34px;
  padding: var(--space-1-5) calc(var(--space-2) + var(--space-0-5));
}
.comment-composer-open:hover .comment-composer-open-surface {
  display: block;
  background: var(--hover);
}
</style>
