<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import CommentSorter from './CommentSorter.vue';
import TicketActivityTabs from './TicketActivityTabs.vue';
import TicketActivityToggle from './TicketActivityToggle.vue';
import TicketComments from './TicketComments.vue';
import TicketHistory from './TicketHistory.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useTicketActivity } from '@/composables/useTicketActivity.js';
import { useTicketHistory } from '@/composables/useTicketHistory.js';

// The ticket's comments and its history, on two tabs under one heading that collapses them.
const props = defineProps({
  /** The ticket whose comments and history are shown. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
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

const panel = useComponentElement(useTemplateRef('panel'));
const { isCollapsed } = useDrawerCollapse();
const { tab } = useTicketActivity();
// The tabs and the history list read what is loaded here.
useTicketHistory(
  () => props.ticket.code,
  () => panel.value,
);
</script>

<template>
  <!-- The tabs stand where a heading was, and a screen reader that moves by headings still needs one. -->
  <VisuallyHidden tag="h5">Comments and history</VisuallyHidden>
  <Flex align="center" class="ticket-activity-head" gap="small">
    <TicketActivityToggle />
    <TicketActivityTabs :comment-count="ticket.comments?.length || 0" />
    <CommentSorter v-if="tab === 'comments' && ticket.comments?.length > 1" />
  </Flex>
  <Block
    v-show="!isCollapsed('comments') && tab === 'comments'"
    id="drawer-section-comments"
    aria-labelledby="activity-comments"
    data-section="comments"
    role="tabpanel"
  >
    <TicketComments
      :code="ticket.code"
      :items="ticket.comments || []"
      :path="ticket.path"
      :root="root"
      :writes="writes"
    />
  </Block>
  <Block
    v-show="!isCollapsed('comments') && tab === 'history'"
    id="drawer-section-history"
    ref="panel"
    aria-labelledby="activity-history"
    class="ticket-activity-panel"
    role="tabpanel"
    tabindex="0"
  >
    <TicketHistory />
  </Block>
</template>

<style scoped>
.ticket-activity-head {
  position: relative;
  margin: 0 0 var(--space-3);
  border-bottom: 1px solid var(--border);
  font-size: var(--fs-sm);
}
.ticket-activity-panel:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--space-1);
  border-radius: var(--radius-xs);
}
@media (max-width: 760px) {
  .ticket-activity-head > * {
    min-height: 28px;
  }
}
</style>
