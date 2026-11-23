<script setup>
import { useTemplateRef } from 'vue';
import ColumnStatus from '@/components/board/ColumnStatus.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import DataTable from '@/components/display/DataTable.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import Badge from '@/components/feedback/Badge.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import Avatar from '@/components/images/Avatar.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TicketLine from '@/components/ticket/TicketLine.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useTicketsTable } from '@/composables/useTicketsTable.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets page's table: one row per ticket with its code, title, type, column, priority, assignee, sprint, points
 * and last update, sorted by a pressed heading. A row opens the ticket in the drawer. At 760 px and narrower each row
 * is two lines, the type glyph, code and title first, then the column, priority, assignee and points without names.
 */
const props = defineProps({
  /** The page's state: `loading`, `error`, `empty` or `ready`. While it is `loading` the table draws skeleton lines. */
  state: {
    type: /** @type {import('vue').PropType<'loading' | 'error' | 'empty' | 'ready'>} */ (String),
    required: true,
  },
});

/** @type {{ key: string, title: string, align?: 'end', primary?: boolean, stackHidden?: boolean, stackEnd?: boolean }[]} */
const HEADERS = [
  { key: 'code', title: 'Code', stackHidden: true },
  { key: 'title', title: 'Title', primary: true },
  { key: 'type', title: 'Type', stackHidden: true },
  { key: 'column', title: 'Column' },
  { key: 'priority', title: 'Priority' },
  { key: 'assignee', title: 'Assignee', stackEnd: true },
  { key: 'sprint', title: 'Sprint', stackHidden: true },
  { key: 'points', title: 'Points', align: 'end' },
  { key: 'updated', title: 'Updated', stackHidden: true },
];

const { sortBy, customKeySort, rows, clearAll } = useTicketsView();
const { cap, count } = useFormat();
const { columnDot, columnTitle } = useBoard();
const table = useTemplateRef('table');
const { openRow, focusRow, ticket } = useTicketsTable(table);

/** Moves focus to the row of a ticket, by its code. */
defineExpose({ focusRow });
</script>

<template>
  <DataTable
    ref="table"
    v-model:sort-by="sortBy"
    caption="Tickets"
    item-value="code"
    must-sort
    stack
    :headers="HEADERS"
    :items="rows"
    :loading="props.state === 'loading'"
    :custom-key-sort="customKeySort"
    @click:row="openRow"
  >
    <template #loading>
      <SkeletonLines :widths="['100%', '100%', '100%', '100%', '100%']" />
    </template>
    <template #no-data>
      <Flex direction="column" align="center" gap="small" class="tickets-table-no-match">
        <Block tag="p" class="tickets-table-none">No tickets match</Block>
        <Button size="small" @click="clearAll">Clear filters</Button>
      </Flex>
    </template>
    <template #[`item.code`]="{ item }">
      <Block tag="span" class="tickets-table-code">{{ ticket(item).code }}</Block>
    </template>
    <template #[`item.title`]="{ item, stacked }">
      <TicketLine v-if="stacked" :ticket="ticket(item)" />
      <Block v-else tag="span" :title="ticket(item).title" class="tickets-table-title">{{ ticket(item).title }}</Block>
    </template>
    <template #[`item.type`]="{ item }">
      <Flex inline tag="span" align="center" gap="small" class="tickets-table-with">
        <TypeGlyph :ticket-type="ticket(item).type" />
        {{ cap(ticket(item).type) }}
      </Flex>
    </template>
    <template #[`item.column`]="{ item, stacked }">
      <Flex v-if="stacked" inline tag="span" align="center" gap="none" class="tickets-table-with">
        <StatusDot :bg-color="columnDot(ticket(item).column)" aria-hidden="true" />
        <VisuallyHidden>{{ columnTitle(ticket(item).column) }}</VisuallyHidden>
      </Flex>
      <ColumnStatus v-else :column="ticket(item).column" class="tickets-table-with" />
    </template>
    <template #[`item.priority`]="{ item, stacked }">
      <Flex inline tag="span" align="center" gap="small" class="tickets-table-with">
        <PriorityMark :level="ticket(item).priority" />
        <VisuallyHidden v-if="stacked">{{ ticket(item).priority }} priority</VisuallyHidden>
        <template v-else>{{ ticket(item).priority }}</template>
      </Flex>
    </template>
    <template #[`item.assignee`]="{ item, stacked }">
      <Flex inline tag="span" align="center" gap="small" class="tickets-table-with">
        <Avatar v-if="ticket(item).assignee" :handle="ticket(item).assignee" aria-hidden="true" />
        <Avatar v-else nobody aria-hidden="true" />
        <VisuallyHidden v-if="stacked">{{
          ticket(item).assignee ? `assigned to ${ticket(item).assignee}` : 'unassigned'
        }}</VisuallyHidden>
        <Block v-else-if="ticket(item).assignee" tag="span">{{ ticket(item).assignee }}</Block>
        <Block v-else tag="span" class="tickets-table-unassigned">Unassigned</Block>
      </Flex>
    </template>
    <template #[`item.sprint`]="{ item }">
      <Block v-if="ticket(item).sprint" tag="span" class="tickets-table-dim">{{ ticket(item).sprint }}</Block>
    </template>
    <template #[`item.points`]="{ item, stacked }">
      <template v-if="ticket(item).points">
        <Badge aria-hidden="true" :title="count(ticket(item).points, 'point')">{{ ticket(item).points }}</Badge>
        <VisuallyHidden v-if="stacked">{{ count(ticket(item).points, 'point') }}</VisuallyHidden>
      </template>
    </template>
    <template #[`item.updated`]="{ item }">
      <RelativeTime v-if="ticket(item).updated" :iso="ticket(item).updated" class="tickets-table-dim" />
    </template>
  </DataTable>
</template>

<style scoped>
.tickets-table-code {
  color: var(--text-dim);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
}

.tickets-table-title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tickets-table-with {
  vertical-align: middle;
}

.tickets-table-dim {
  color: var(--text-dim);
  font-size: var(--fs-xs);
}

.tickets-table-unassigned {
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .tickets-table-no-match {
    padding: 28px 16px;
  }
}

.tickets-table-none {
  margin: 0;
  color: var(--text-dim);
}
</style>
