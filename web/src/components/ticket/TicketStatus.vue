<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import FieldChip from './FieldChip.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useFieldSave } from '@/composables/useFieldSave.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketStatus } from '@/composables/useTicketStatus.js';

// The ticket's status in the drawer header: its column's dot and title as a menu button that moves the ticket to
// another column. Without write access it is plain text. open() opens the menu from the keyboard.
const props = defineProps({
  /** The ticket whose status is shown. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  /** The ticket's write actions; without them the status is read-only. */
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
});

const chip = useTemplateRef('chip');
const { columnDot, columnTitle } = useBoard();
const { laneItems } = useFieldMenus();
const { meta, canWrite } = useMeta();
const { pick, step, flushStep } = useFieldSave(() => props.ticket, props.writes);

const { open } = useTicketStatus(chip);

defineExpose({ open });
</script>

<template>
  <FieldChip
    ref="chip"
    field="column"
    variant="ghost"
    shortcut="M"
    :label="`Status: ${columnTitle(ticket.column)}`"
    :items="canWrite ? laneItems(meta?.columns ?? [], ticket.column) : null"
    :read-only="!canWrite"
    @pick="pick('column', $event)"
    @step="step('column', $event)"
    @focusout="flushStep"
  >
    <template #prepend><StatusDot :bg-color="columnDot(ticket.column)" /></template>
    <Block tag="span" class="ticket-status-title">{{ columnTitle(ticket.column) }}</Block>
  </FieldChip>
</template>

<style scoped>
.ticket-status-title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 760px) {
  .ticket-status-title {
    max-width: 12ch;
  }
}
</style>
