<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import List from '@/components/containers/List.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import TicketHistoryAvatar from './TicketHistoryAvatar.vue';
import TicketHistoryChange from './TicketHistoryChange.vue';
import { useFormat } from '@/composables/useFormat.js';
import { useTicketHistoryEntry } from '@/composables/useTicketHistoryEntry.js';

// One history entry: who did what and when, with a line for each changed field.
const props = defineProps({
  /** The entry. */
  entry: {
    type: /** @type {import('vue').PropType<import('@/api/tickets.js').HistoryEntry>} */ (Object),
    required: true,
  },
});

const { formatDate } = useFormat();
const { name, action, via, lines } = useTicketHistoryEntry(() => props.entry);
</script>

<template>
  <Grid gap="default" tag="li" template="auto minmax(0, 1fr)">
    <TicketHistoryAvatar :handle="entry.by" />
    <Flex class="ticket-history-entry" direction="column" gap="x-small" justify="center">
      <Block class="ticket-history-entry-summary" tag="p">
        <strong class="ticket-history-entry-author">{{ name }}</strong> {{ action }}
        <Block class="ticket-history-entry-time" tag="span">
          <!-- A screen reader hears the full date, which a pointer gets from the tooltip. -->
          &nbsp;<RelativeTime :iso="entry.at" aria-hidden="true" />
          <VisuallyHidden>{{ formatDate(entry.at) }}</VisuallyHidden>
          <template v-if="via"> · {{ via }}</template>
        </Block>
      </Block>
      <List v-if="lines.length" gap="x-small">
        <TicketHistoryChange v-for="line in lines" :key="line.field" :change="line" />
      </List>
    </Flex>
  </Grid>
</template>

<style scoped>
.ticket-history-entry {
  font-size: var(--fs-md);
  overflow-wrap: anywhere;
}
.ticket-history-entry-summary {
  margin: 0;
  line-height: 1.5;
}
.ticket-history-entry-author {
  font-weight: 600;
}
.ticket-history-entry-time {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
}
</style>
