<script setup>
import Flex from '@/components/containers/Flex.vue';
import SortControl from '@/components/board/SortControl.vue';
import { useCommentOrder } from '@/composables/useCommentOrder.js';
import { useCommentThreads } from '@/composables/useCommentThreads.js';
import { useItems } from '@/composables/useItems.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * The button that switches a ticket's comment threads between newest first and oldest first. It shows only while the
 * ticket has two threads or more, since the order changes nothing for one.
 */
const props = defineProps({
  ...makeItemsProps({
    /** The ticket's comments, replies included. */
    items: () => /** @type {import('@/api/tickets.js').Comment[]} */ ([]),
    /** The key of a comment that holds its text. */
    itemTitle: 'body',
    /** The key of a comment that identifies it. */
    itemValue: 'id',
  }),
});

const { orderItems, orderLabel, setOrder } = useCommentOrder();
const { threads } = useCommentThreads(useItems(props));
</script>

<template>
  <Flex v-if="threads.length > 1" class="comment-sorter" gap="none">
    <SortControl
      :aria-label="`Sort comments: ${orderLabel.toLowerCase()}`"
      :items="orderItems"
      :text="orderLabel"
      name="Sort comments"
      persistent-text
      size="x-small"
      @pick="setOrder"
      @step="setOrder"
    />
  </Flex>
</template>

<style scoped>
.comment-sorter {
  margin-inline-start: auto;
}
</style>
