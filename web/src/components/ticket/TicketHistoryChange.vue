<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import IconArrowRight from '@/components/icons/IconArrowRight.vue';
import TicketHistoryValue from './TicketHistoryValue.vue';

// One changed field of a history entry: its name, then the old value and the new one, or the text that stands for both.
const props = defineProps({
  /** The line: the field, its name, and either `from` and `to` or `text`. */
  change: {
    type: /** @type {import('vue').PropType<import('@/composables/useTicketHistoryEntry.js').HistoryLine>} */ (Object),
    required: true,
  },
});
</script>

<template>
  <Flex align="center" class="ticket-history-change" gap="small" tag="li" wrap>
    <Block class="ticket-history-change-field" tag="span">{{ props.change.label }}</Block>
    <TicketHistoryValue v-if="props.change.text !== undefined" :value="props.change.text" />
    <template v-else>
      <TicketHistoryValue :field="props.change.field" :value="props.change.from" />
      <IconArrowRight class="ticket-history-change-arrow" size="x-small" />
      <VisuallyHidden>to</VisuallyHidden>
      <TicketHistoryValue :field="props.change.field" :value="props.change.to" />
    </template>
  </Flex>
</template>

<style scoped>
.ticket-history-change {
  row-gap: var(--space-0-5);
  font-size: var(--fs-sm);
  line-height: 1.5;
}
.ticket-history-change-field,
.ticket-history-change-arrow {
  color: var(--text-dim);
}
.ticket-history-change-arrow {
  flex: none;
}
</style>
