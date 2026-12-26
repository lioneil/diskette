<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import CliHint from './CliHint.vue';
import CommentComposer from './CommentComposer.vue';
import CommentItem from './CommentItem.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useTicketComments } from '@/composables/useTicketComments.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

const props = defineProps({
  ...makeItemsProps({
    /** The ticket's comments, replies included. */
    items: () => /** @type {import('@/api/tickets.js').Comment[]} */ ([]),
    /** The key of a comment that holds its text. */
    itemTitle: 'body',
    /** The key of a comment that identifies it. */
    itemValue: 'id',
  }),
  /** The code of the ticket the comments belong to. */
  code: { type: String, required: true },
  /** The directory that relative links and images in a comment resolve against. */
  root: { type: String, default: '' },
  /** The comment writes. */
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useCommentWrites.js').useCommentWrites>>} */ (
      Object
    ),
    required: true,
  },
});

const area = useComponentElement(useTemplateRef('area'));
const composer = useTemplateRef('composer');
const { rows, canWrite } = useTicketComments(props, { area, composer });
</script>

<template>
  <Flex ref="area" data-component="TicketComments" direction="column" gap="x-large">
    <CommentComposer v-if="canWrite" :key="code" ref="composer" :code="code" :writes="writes" />
    <Flex v-if="rows.length" direction="column" gap="none">
      <Block
        v-for="row in rows"
        :key="row.value"
        :class="[
          'ticket-comments-row',
          { 'ticket-comments-reply': row.isReply, 'ticket-comments-reply-first': row.isFirstReply },
        ]"
      >
        <CommentItem :comment="row.raw" :root="root" />
      </Block>
    </Flex>
    <CliHint v-else-if="!canWrite"
      >No comments yet. Add one with <code>diskette comment {{ code }} "…"</code>.</CliHint
    >
  </Flex>
</template>

<style scoped>
.ticket-comments-row + .ticket-comments-row {
  margin-top: var(--space-4);
}
/* A reply lines up with its parent's text, and the bar runs unbroken down a thread's replies. */
.ticket-comments-row.ticket-comments-reply {
  margin-left: calc(32px + var(--space-3));
  padding-top: var(--space-4);
  padding-left: var(--space-3);
  border-left: 2px solid var(--border);
  margin-top: 0;
}
.ticket-comments-row.ticket-comments-reply-first {
  padding-top: 0;
  margin-top: var(--space-6);
}
</style>
