<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import CommentSorter from './CommentSorter.vue';
import TicketActivityTabs from './TicketActivityTabs.vue';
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
const { isCollapsed, toggle } = useDrawerCollapse();
const { tab } = useTicketActivity();
const { entries, error, load } = useTicketHistory(
  () => props.ticket.code,
  () => panel.value,
);
</script>

<template>
  <Flex align="center" class="ticket-activity-head" gap="small">
    <Button
      :aria-controls="`drawer-section-${tab}`"
      :aria-expanded="!isCollapsed('comments')"
      aria-label="Comments and history"
      class="ticket-activity-toggle"
      unstyled
      @click="toggle('comments')"
    >
      <IconChevronDown class="ticket-activity-chevron" size="small" />
    </Button>
    <TicketActivityTabs :comment-count="ticket.comments?.length || 0" :history-count="entries?.length" />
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
    <TicketHistory :entries="entries" :error="error" @retry="load" />
  </Block>
</template>

<style scoped>
.ticket-activity-head {
  position: relative;
  margin: 0 0 14px;
  border-bottom: 1px solid var(--border);
  font-size: var(--fs-sm);
}
/* The arrow is in the drawer body's left padding, where the other sections have theirs, so the tabs line up with the
   content */
.ticket-activity-toggle {
  position: absolute;
  top: 50%;
  left: -20px;
  translate: 0 -50%;
  display: grid;
  place-items: center;
  width: 20px;
  height: 26px;
  padding: 0 0 0 2px;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  color: var(--text-dim);
  cursor: pointer;
}
.ticket-activity-toggle:hover {
  background: var(--hover);
}
.ticket-activity-toggle:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  /* Drawn inside the button, which ends where the first tab's text starts */
  outline-offset: calc(-1 * var(--focus-width));
  background: var(--hover);
}
.ticket-activity-chevron {
  transition: transform var(--dur) var(--ease);
}
.ticket-activity-toggle[aria-expanded='false'] .ticket-activity-chevron {
  transform: rotate(-90deg);
}
.ticket-activity-panel:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 4px;
  border-radius: 4px;
}
@media (max-width: 760px) {
  .ticket-activity-head > *,
  .ticket-activity-toggle {
    min-height: 28px;
  }
  .ticket-activity-toggle {
    left: -18px;
    width: 18px;
  }
}
</style>
