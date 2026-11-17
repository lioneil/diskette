<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import Button from '@/components/controls/Button.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import ProgressBar from '@/components/feedback/ProgressBar.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import EpicCounts from './EpicCounts.vue';
import EpicTicketRow from './EpicTicketRow.vue';
import SectionHeader from './SectionHeader.vue';
import { useDrawerAdd } from '@/composables/useDrawerAdd.js';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useEpicTickets } from '@/composables/useEpicTickets.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * The Tickets section of an epic's drawer: the heading with the count and, where the board may write, an Add button, a
 * progress line and bar, and the epic's tickets with the open ones first. Pressing a row opens that ticket. Collapsing
 * the section folds the line, the bar and the rows and keeps the heading, the count and the Add button.
 */
const props = defineProps({
  /** The epic whose tickets the section lists: `code`. */
  epic: { type: Object, required: true },
  /** Whether the board may write; without it the Add button is left out. */
  writable: { type: Boolean, default: false },
});

const { rows, total, progress, percent, isTabbable, onFocusin, onKeydown } = useEpicTickets(() => props.epic.code);
const { isCollapsed, toggle } = useDrawerCollapse();
const { addTicket } = useDrawerAdd();
const { open } = useTicketRoute();
</script>

<template>
  <SectionHeader
    title="Tickets"
    :count="total"
    :collapsed="isCollapsed('tickets')"
    controls="drawer-section-tickets"
    @toggle="toggle('tickets')"
  >
    <template #actions>
      <Button
        v-if="props.writable"
        size="x-small"
        :aria-label="`Add a ticket to ${epic.code}`"
        title="Add"
        @click="addTicket(epic.code)"
      >
        <IconPlus /> Add
      </Button>
    </template>
  </SectionHeader>
  <Block v-show="!isCollapsed('tickets')" id="drawer-section-tickets" data-section="tickets">
    <Flex direction="column" gap="x-small" class="epic-tickets-progress">
      <EpicCounts :progress="progress" />
      <ProgressBar :model-value="percent" color="success" aria-hidden="true" />
    </Flex>
    <EmptyMessage v-if="!rows.length">No tickets in this epic yet.</EmptyMessage>
    <List v-else role="list" aria-label="Tickets" data-epic-ticket-list @focusin="onFocusin" @keydown="onKeydown">
      <EpicTicketRow v-for="t in rows" :key="t.code" :ticket="t" :tabbable="isTabbable(t.code)" @open="open" />
    </List>
  </Block>
</template>

<style scoped>
.epic-tickets-progress {
  margin: -2px 0 10px;
}
</style>
