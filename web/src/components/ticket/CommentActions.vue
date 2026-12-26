<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import { useFormat } from '@/composables/useFormat.js';

// Edit and Delete under one of the viewer's own comments. Each names its comment, since the words repeat down the list.
defineProps({
  /** The comment the buttons act on. */
  comment: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Comment>} */ (Object), required: true },
});

/**
 * The events the buttons emit: `edit` and `delete`.
 *
 * @type {{(e: 'edit'): void, (e: 'delete'): void}}
 */
const emit = defineEmits(['edit', 'delete']);

const { relativeTime } = useFormat();
</script>

<template>
  <Flex class="comment-actions" gap="x-small">
    <Button
      :aria-label="`Edit the comment by ${comment.author}, ${relativeTime(comment.created)}`"
      data-action="edit"
      size="x-small"
      @click="emit('edit')"
    >
      Edit
    </Button>
    <Button
      :aria-label="`Delete the comment by ${comment.author}, ${relativeTime(comment.created)}`"
      size="x-small"
      @click="emit('delete')"
    >
      Delete
    </Button>
  </Flex>
</template>

<style scoped>
/* The ghost buttons' padding is pulled back, so their words line up with the comment's text. */
.comment-actions {
  margin-left: calc(-1 * var(--space-2));
}
</style>
