<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import IconPencil from '@/components/icons/IconPencil.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useFormat } from '@/composables/useFormat.js';

// Edit and Delete under one of the viewer's own comments. Each names its comment, since the icons repeat down the list.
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
      icon
      size="small"
      title="Edit"
      @click="emit('edit')"
    >
      <IconPencil size="small" />
    </Button>
    <Button
      :aria-label="`Delete the comment by ${comment.author}, ${relativeTime(comment.created)}`"
      icon
      size="small"
      title="Delete"
      @click="emit('delete')"
    >
      <IconTrash2 size="small" />
    </Button>
  </Flex>
</template>

<style scoped>
/* The first button's border and padding are pulled back, so its icon lines up with the comment's text. */
.comment-actions {
  margin-left: calc(-1 * (var(--space-1) + 1px));
}
/* On a phone the button is 40px wide with its 14px icon in the middle. */
@media (max-width: 640px) {
  .comment-actions {
    margin-left: calc(-1 * (var(--space-3) + 1px));
  }
}
</style>
