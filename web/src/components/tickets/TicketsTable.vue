<script setup>
import { useTemplateRef } from 'vue';
import ColumnStatus from '@/components/board/ColumnStatus.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import DataTable from '@/components/display/DataTable.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import Badge from '@/components/feedback/Badge.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import Avatar from '@/components/images/Avatar.vue';
import DueDate from '@/components/ticket/DueDate.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TicketLine from '@/components/ticket/TicketLine.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import TicketsNoMatch from '@/components/tickets/TicketsNoMatch.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePageUrl } from '@/composables/usePageUrl.js';
import { useTickets } from '@/composables/useTickets.js';
import { useTicketsTable } from '@/composables/useTicketsTable.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets page's table: one row per ticket with its code, title, type, column, priority, assignee, sprint, due
 * date, points and last update, sorted by a pressed heading: ascending, descending, then in planning order. A row opens the
 * ticket in the drawer. The table shows one page of the rows, the page kept in the address and the page size saved.
 * At 760 px and narrower each row is two lines, the type glyph, code and title first, then the
 * column, priority, due date, assignee and points, the assignee without a name. While the page is loading the table draws skeleton rows.
 */

/** @type {{ key: string, title: string, width?: number, align?: 'end', primary?: boolean, stackHidden?: boolean, stackEnd?: boolean, stackBefore?: string }[]} */
const HEADERS = [
  { key: 'code', title: 'Code', width: 92, stackHidden: true },
  { key: 'title', title: 'Title', primary: true },
  { key: 'type', title: 'Type', width: 100, stackHidden: true },
  { key: 'column', title: 'Column', width: 116 },
  { key: 'priority', title: 'Priority', width: 104 },
  { key: 'assignee', title: 'Assignee', width: 124, stackEnd: true },
  { key: 'sprint', title: 'Sprint', width: 108, stackHidden: true },
  // A stacked row ends with the assignee at its right end, so the date goes before it, after the priority.
  { key: 'due', title: 'Due', width: 116, stackBefore: 'assignee' },
  { key: 'points', title: 'Points', width: 88, align: 'end' },
  { key: 'updated', title: 'Updated', width: 104, stackHidden: true },
];

const { state } = useTickets();
const { text, filters, archived, sortBy, itemsPerPage, itemsPerPageOptions, isArchivePending, customKeySort, rows } =
  useTicketsView();
const page = usePageUrl([text, filters, archived]);
const { cap, count } = useFormat();
const { columnDot, columnTitle } = useBoard();
const table = useTemplateRef('table');
const { openRow, focusRow, ticket, headers } = useTicketsTable(table, HEADERS);

/** Moves focus to the row of a ticket, by its code. */
defineExpose({ focusRow });
</script>

<template>
  <DataTable
    ref="table"
    v-model:items-per-page="itemsPerPage"
    v-model:page="page"
    v-model:sort-by="sortBy"
    :custom-key-sort="customKeySort"
    :headers="headers"
    :items="rows"
    :items-per-page-options="itemsPerPageOptions"
    :loading="state === 'loading' || isArchivePending"
    caption="Tickets"
    item-value="code"
    stack
    @click:row="openRow"
  >
    <template #no-data>
      <TicketsNoMatch />
    </template>
    <template #[`item.code`]="{ item }">
      <Block class="tickets-table-code" tag="span">{{ ticket(item).code }}</Block>
    </template>
    <template #[`item.title`]="{ item, isStacked }">
      <TicketLine v-if="isStacked" :ticket="ticket(item)" />
      <Block v-else :title="ticket(item).title" class="tickets-table-title" tag="span">{{ ticket(item).title }}</Block>
    </template>
    <template #[`item.type`]="{ item }">
      <Flex align="center" class="tickets-table-cell" gap="small" inline tag="span">
        <TypeGlyph :ticket-type="ticket(item).type" />
        {{ cap(ticket(item).type) }}
      </Flex>
    </template>
    <template #[`item.column`]="{ item, isStacked }">
      <Flex v-if="isStacked" align="center" class="tickets-table-cell" gap="none" inline tag="span">
        <StatusDot :bg-color="columnDot(ticket(item).column)" aria-hidden="true" />
        <VisuallyHidden>{{ columnTitle(ticket(item).column) }}</VisuallyHidden>
      </Flex>
      <ColumnStatus v-else :column="ticket(item).column" class="tickets-table-cell" />
    </template>
    <template #[`item.priority`]="{ item, isStacked }">
      <Flex align="center" class="tickets-table-cell" gap="small" inline tag="span">
        <PriorityMark :level="ticket(item).priority" />
        <VisuallyHidden v-if="isStacked">{{ ticket(item).priority }} priority</VisuallyHidden>
        <template v-else>{{ ticket(item).priority }}</template>
      </Flex>
    </template>
    <template #[`item.assignee`]="{ item, isStacked }">
      <Flex align="center" class="tickets-table-cell" gap="small" inline tag="span">
        <Avatar v-if="ticket(item).assignee" :handle="ticket(item).assignee" aria-hidden="true" />
        <Avatar v-else aria-hidden="true" nobody />
        <VisuallyHidden v-if="isStacked">{{
          ticket(item).assignee ? `assigned to ${ticket(item).assignee}` : 'unassigned'
        }}</VisuallyHidden>
        <Block v-else-if="ticket(item).assignee" tag="span">{{ ticket(item).assignee }}</Block>
        <Block v-else class="tickets-table-unassigned" tag="span">Unassigned</Block>
      </Flex>
    </template>
    <template #[`item.sprint`]="{ item }">
      <Block v-if="ticket(item).sprint" class="tickets-table-dim" tag="span">{{ ticket(item).sprint }}</Block>
    </template>
    <template #[`item.due`]="{ item, isStacked }">
      <DueDate :hide-icon="!isStacked" :ticket="ticket(item)" class="tickets-table-cell" />
    </template>
    <template #[`item.points`]="{ item }">
      <template v-if="ticket(item).points != null">
        <Badge :title="count(ticket(item).points, 'point')" aria-hidden="true">{{ ticket(item).points }}</Badge>
        <VisuallyHidden>{{ count(ticket(item).points, 'point') }}</VisuallyHidden>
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

.tickets-table-cell {
  vertical-align: middle;
}

.tickets-table-dim {
  color: var(--text-dim);
  font-size: var(--fs-xs);
}

.tickets-table-unassigned {
  color: var(--text-dim);
}
</style>
