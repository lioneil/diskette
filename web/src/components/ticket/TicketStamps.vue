<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import DescriptionItem from '@/components/containers/DescriptionItem.vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';
import Flex from '@/components/containers/Flex.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import Avatar from '@/components/images/Avatar.vue';
import { useTicketMeta } from '@/composables/useTicketMeta.js';

// The dates of a ticket as rows of label and value: when it was opened, with its reporter, and when it was updated.
const props = defineProps({
  /** The ticket whose dates are shown. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  /** The number of label and value pairs in a row. */
  columns: { type: /** @type {import('vue').PropType<1 | 2>} */ (Number), default: 2 },
});

const { stamps } = useTicketMeta(() => props.ticket);
const template = computed(() =>
  props.columns === 1 ? '76px minmax(0, 1fr)' : '64px minmax(0, 1fr) 64px minmax(0, 1fr)',
);
</script>

<template>
  <DescriptionList size="small" align="center" gap="x-small" column-gap="small" :columns="template">
    <DescriptionItem v-for="s in stamps" :key="s.label" :term="s.label" muted>
      <Flex v-if="s.label === 'Opened' && ticket.reporter" tag="span" inline align="center" gap="x-small">
        <Avatar :handle="ticket.reporter" size="small" />
        <Block tag="span">{{ ticket.reporter }},</Block>
        <RelativeTime class="ticket-stamps-time" :iso="s.iso" />
      </Flex>
      <RelativeTime v-else class="ticket-stamps-time" :iso="s.iso" />
    </DescriptionItem>
  </DescriptionList>
</template>

<style scoped>
.ticket-stamps-time {
  color: var(--text-dim);
  text-decoration: underline dotted color-mix(in srgb, var(--text-dim) 60%, transparent);
  text-underline-offset: 3px;
}
</style>
