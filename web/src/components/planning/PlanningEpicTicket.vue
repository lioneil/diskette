<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import Badge from '@/components/feedback/Badge.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';

/**
 * One ticket line of an expanded epic on the Planning page: its type, its code over its title (up to two lines), the
 * dot and name of its column and its points. A line is reached with the arrow keys, so it is never a Tab stop.
 */
defineProps({
  /** The ticket: `code`, `title`, `type`, `column` and `points`. */
  ticket: { type: Object, required: true },
});

/**
 * The ticket was picked.
 *
 * @type {(e: 'pick', code: string) => void}
 */
const emit = defineEmits(['pick']);

const { columnDot, columnTitle, isResolved } = useBoard();
const { count } = useFormat();
</script>

<template>
  <Flex
    role="treeitem"
    tabindex="-1"
    align="start"
    gap="small"
    :data-epic-ticket="ticket.code"
    :class="['planning-epic-ticket', { 'planning-epic-ticket-done': isResolved(ticket.column) }]"
    @click="emit('pick', ticket.code)"
  >
    <TypeGlyph :ticket-type="ticket.type" class="planning-epic-ticket-glyph" />
    <Flex direction="column" gap="none" class="planning-epic-ticket-text">
      <Block tag="span" class="planning-epic-ticket-code">{{ ticket.code }}</Block>
      <Block tag="span" :title="ticket.title" class="planning-epic-ticket-title">{{ ticket.title }}</Block>
    </Flex>
    <StatusDot :bg-color="columnDot(ticket.column)" class="planning-epic-ticket-dot" />
    <VisuallyHidden>{{ columnTitle(ticket.column) }}</VisuallyHidden>
    <Badge
      v-if="ticket.points"
      variant="soft"
      :title="count(ticket.points, 'point')"
      class="planning-epic-ticket-points"
    >
      {{ ticket.points }}<VisuallyHidden>{{ ticket.points === 1 ? ' point' : ' points' }}</VisuallyHidden>
    </Badge>
  </Flex>
</template>

<style scoped>
.planning-epic-ticket {
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  cursor: pointer;
}

.planning-epic-ticket:hover {
  background: var(--hover);
}

.planning-epic-ticket:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}

.planning-epic-ticket-glyph {
  margin-top: 2px;
}

.planning-epic-ticket-text {
  flex: 1;
  min-width: 0;
}

.planning-epic-ticket-code {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.planning-epic-ticket-title {
  margin-top: 1px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
  line-height: 1.35;
}

.planning-epic-ticket-done .planning-epic-ticket-title {
  color: var(--text-dim);
}

.planning-epic-ticket-dot {
  margin-top: 5px;
}

.planning-epic-ticket-points {
  margin-top: 1px;
}
</style>
