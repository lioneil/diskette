<script setup>
import { useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import CliHint from './CliHint.vue';
import CommentComposer from './CommentComposer.vue';
import CommentItem from './CommentItem.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useTicketComments } from '@/composables/useTicketComments.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

const props = defineProps({
  ...makeItemsProps({
    /** The ticket's comments. */
    items: () => /** @type {import('@/api/tickets.js').Comment[]} */ ([]),
    /** The key of a comment that holds its text. */
    itemTitle: 'body',
    /** The key of a comment that identifies it. */
    itemValue: 'id',
  }),
  /** The code of the ticket the comments belong to. */
  code: { type: String, required: true },
  /** The ticket file's path, which says where a new comment's file goes. */
  path: { type: String, default: '' },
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
    <CommentComposer
      v-if="canWrite"
      :key="code"
      ref="composer"
      :code="code"
      :path="path"
      :root="root"
      :writes="writes"
    />
    <Flex v-if="rows.length" direction="column" gap="large">
      <CommentItem v-for="row in rows" :key="row.value" :comment="row.raw" :root="root" />
    </Flex>
    <CliHint v-else-if="!canWrite"
      >No comments yet. Add one with <code>diskette comment {{ code }} "…"</code>.</CliHint
    >
  </Flex>
</template>
