<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import PriorityMark from './PriorityMark.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useTicketHistoryValue } from '@/composables/useTicketHistoryValue.js';

// One value of a changed field, drawn as the drawer shows that field: a priority with its mark, a status with its dot
// and title, a date as a day. A missing one reads "None".
const props = defineProps({
  /** The field the value belongs to; empty for plain text. */
  field: { type: String, default: '' },
  /** The value. */
  value: { type: [String, Number, Array], default: '' },
});

const { columnDot } = useBoard();
const { kind, text } = useTicketHistoryValue(
  () => props.field,
  () => props.value,
);
</script>

<template>
  <Flex
    :class="['ticket-history-value', { 'ticket-history-value-none': kind === 'none' }]"
    align="center"
    gap="x-small"
    inline
    tag="span"
  >
    <PriorityMark v-if="kind === 'priority'" :level="text" :text="text" />
    <template v-else>
      <StatusDot v-if="kind === 'column'" :bg-color="columnDot(String(value))" />
      <Block tag="span">{{ text }}</Block>
    </template>
  </Flex>
</template>

<style scoped>
.ticket-history-value {
  max-width: 100%;
  --priority-size: 14px;
}
.ticket-history-value-none {
  color: var(--text-dim);
}
</style>
