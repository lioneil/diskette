<script setup>
import Flex from '@/components/containers/Flex.vue';
import SortControl from '@/components/controls/SortControl.vue';
import { useCommentOrder } from '@/composables/useCommentOrder.js';

/** The button that switches the ticket drawer's comment threads between newest first and oldest first. */
const { orderItems, orderLabel, setOrder } = useCommentOrder();
</script>

<template>
  <Flex class="comment-sorter" gap="none">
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
