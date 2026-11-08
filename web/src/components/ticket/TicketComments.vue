<script setup>
import Flex from '@/components/containers/Flex.vue';
import CliHint from './CliHint.vue';
import CommentItem from './CommentItem.vue';
import { useCommentThreads } from '@/composables/useCommentThreads.js';
import { useItems } from '@/composables/useItems.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

const props = defineProps(
  makeItemsProps({
    /** The code of the ticket the comments belong to. */
    code: { type: String, required: true },
    /** The ticket's comments, replies included. */
    items: {
      type: /** @type {import('vue').PropType<import('@/api/tickets.js').Comment[]>} */ (Array),
      required: true,
    },
    /** The key of a comment that holds its text. */
    itemTitle: { type: String, default: 'body' },
    /** The key of a comment that identifies it. */
    itemValue: { type: String, default: 'id' },
    /** The directory that relative links and images in a comment resolve against. */
    root: { type: String, default: '' },
  }),
);

const { threads } = useCommentThreads(useItems(props));
</script>

<template>
  <Flex v-if="threads.length" direction="column" gap="large" data-component="TicketComments">
    <CommentItem v-for="t in threads" :key="t.comment.value" :comment="t.comment.raw" :root="root">
      <Flex v-if="t.replies.length" direction="column" gap="large" class="ticket-comments-replies">
        <CommentItem v-for="r in t.replies" :key="r.value" :comment="r.raw" :root="root" />
      </Flex>
    </CommentItem>
  </Flex>
  <CliHint v-else
    >No comments yet. Add one with <code>diskette comment {{ code }} "…"</code>.</CliHint
  >
</template>

<style scoped>
.ticket-comments-replies {
  grid-column: 2;
  margin-top: 12px;
  padding-left: 12px;
  border-left: 2px solid var(--border);
}
</style>
