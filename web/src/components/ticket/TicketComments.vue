<script setup>
import Flex from '@/components/containers/Flex.vue';
import CliHint from './CliHint.vue';
import CommentItem from './CommentItem.vue';
import { useCommentOrder } from '@/composables/useCommentOrder.js';
import { useCommentThreads } from '@/composables/useCommentThreads.js';
import { useItems } from '@/composables/useItems.js';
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
});

const { order } = useCommentOrder();
const { threads } = useCommentThreads(useItems(props), order);
</script>

<template>
  <Flex v-if="threads.length" data-component="TicketComments" direction="column" gap="large">
    <CommentItem v-for="t in threads" :key="t.comment.value" :comment="t.comment.raw" :root="root">
      <Flex v-if="t.replies.length" class="ticket-comments-replies" direction="column" gap="large">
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
