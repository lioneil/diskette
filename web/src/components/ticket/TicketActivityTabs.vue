<script setup>
import { computed } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import { useTicketActivity } from '@/composables/useTicketActivity.js';
import { useTicketHistory } from '@/composables/useTicketHistory.js';

// The Comments and History tabs, each with its count. They are one Tab stop, and the arrows move between them.
const props = defineProps({
  /** How many comments the ticket has. */
  commentCount: { type: Number, required: true },
});

const { tab, choose, onKeydown } = useTicketActivity();
const { entries } = useTicketHistory();
const tabs = computed(() => [
  { name: 'comments', label: 'Comments', count: props.commentCount },
  { name: 'history', label: 'History', count: entries.value?.length },
]);
</script>

<template>
  <Flex
    aria-label="Comments and history"
    data-component="TicketActivityTabs"
    gap="large"
    role="tablist"
    @keydown="onKeydown"
  >
    <Button
      v-for="t in tabs"
      :id="`activity-${t.name}`"
      :key="t.name"
      :aria-controls="`drawer-section-${t.name}`"
      :aria-selected="tab === t.name"
      :tabindex="tab === t.name ? 0 : -1"
      class="ticket-activity-tabs-tab"
      role="tab"
      unstyled
      @click="choose(t.name)"
    >
      {{ t.label }}
      <em v-if="t.count !== undefined" class="ticket-activity-tabs-count">{{ t.count }}</em>
    </Button>
  </Flex>
</template>

<style scoped>
.ticket-activity-tabs-tab {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  min-height: 34px;
  margin-bottom: -1px;
  padding: 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  font: inherit;
  font-weight: 700;
  color: var(--text-dim);
  cursor: pointer;
}
.ticket-activity-tabs-tab:hover,
.ticket-activity-tabs-tab[aria-selected='true'] {
  color: var(--text);
}
.ticket-activity-tabs-tab[aria-selected='true'] {
  border-bottom-color: var(--accent);
}
.ticket-activity-tabs-tab:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--space-0-5);
  border-radius: var(--radius-xs);
}
.ticket-activity-tabs-count {
  font-style: normal;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--text-dim);
}
</style>
