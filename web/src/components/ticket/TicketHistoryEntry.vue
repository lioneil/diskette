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
        <!-- The non-breaking space widens the gap before the time. It stays with the action, so a time that wraps is not
             indented. -->
        <strong class="ticket-history-entry-author">{{ name }}</strong> {{ action }}&nbsp;
        <Block class="ticket-history-entry-time" tag="span">
          <!-- A time typed by hand may be no date, which would read as just now. -->
          <template v-if="!Number.isNaN(Date.parse(entry.at))">
            <!-- A screen reader hears the full date, which a pointer gets from the tooltip. -->
            <RelativeTime :iso="entry.at" aria-hidden="true" class="ticket-history-entry-when" />
            <VisuallyHidden>{{ formatDate(entry.at) }}</VisuallyHidden>
          </template>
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
/* An inline block moves to the next line as one piece, and wraps inside only when a long source is wider than a line. */
.ticket-history-entry-time {
  display: inline-block;
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
.ticket-history-entry-when {
  white-space: nowrap;
}
</style>
