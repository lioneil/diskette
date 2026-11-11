<script setup>
import Block from '@/components/containers/Block.vue';
import DescriptionItem from '@/components/containers/DescriptionItem.vue';
import Flex from '@/components/containers/Flex.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import Avatar from '@/components/images/Avatar.vue';
import TicketMetaList from './TicketMetaList.vue';
import { useTicketMeta } from '@/composables/useTicketMeta.js';

// The dates of a ticket as rows of label and value: when it was opened, with its reporter, when it was updated, and
// when it was resolved, for the rows the ticket has.
const props = defineProps({
  /** The ticket whose dates are shown. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  /** The number of label and value pairs in a row. */
  columns: { type: /** @type {import('vue').PropType<1 | 2 | 3>} */ (Number), default: 2 },
});

const { stamps } = useTicketMeta(() => props.ticket);
</script>

<template>
  <TicketMetaList :columns="columns">
    <DescriptionItem v-for="s in stamps" :key="s.label" :term="s.label" muted>
      <Flex
        v-if="s.label === 'Opened' && ticket.reporter"
        tag="span"
        inline
        wrap
        align="center"
        gap="x-small"
        class="ticket-stamps-opened"
      >
        <Avatar :handle="ticket.reporter" size="small" />
        <Block tag="span">{{ ticket.reporter }},</Block>
        <RelativeTime class="ticket-stamps-time" :iso="s.iso" />
      </Flex>
      <RelativeTime v-else class="ticket-stamps-time" :iso="s.iso" />
    </DescriptionItem>
  </TicketMetaList>
</template>

<style scoped>
.ticket-stamps-opened {
  color: var(--text-dim);
}
.ticket-stamps-time {
  color: var(--text-dim);
  text-decoration: underline dotted color-mix(in srgb, var(--text-dim) 60%, transparent);
  text-underline-offset: 3px;
}
</style>
