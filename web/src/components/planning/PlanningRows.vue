<script setup>
import { useTemplateRef } from 'vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import PlanningDoneDivider from '@/components/planning/PlanningDoneDivider.vue';
import PlanningRow from '@/components/planning/PlanningRow.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { usePlanningRowEntries } from '@/composables/usePlanningRowEntries.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { useItems } from '@/composables/useItems.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningSortable } from '@/composables/usePlanningSortable.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * The ticket rows of one Planning group, as a list. An empty group says why it is empty instead.
 */
const props = defineProps({
  ...makeItemsProps({
    /** The tickets, in the order to show them. */
    items: () => /** @type {import('@/api/tickets.js').Ticket[]} */ ([]),
    /** The key of a ticket that holds its code, also each row's key. */
    itemValue: 'code',
  }),
  /** The list's id, which the group's chevron controls. */
  id: { type: String, required: true },
  /** What the list says when it has no rows. */
  empty: { type: String, required: true },
  /** The row list the rows belong to, `main` or `closed`, one Tab stop each. */
  list: { type: /** @type {import('vue').PropType<'main' | 'closed'>} */ (String), default: 'main' },
  /** Whether each row shows its drag handle. */
  handle: { type: Boolean, default: false },
  /** The code of the group the rows belong to, which a drag reads to name its target. */
  group: { type: String, default: '' },
  /** Whether the rows can be dragged to and from this list. */
  draggable: { type: Boolean, default: false },
  /** The index of the first done row, which a Done line is drawn above. No line is drawn for -1 or 0, a group with no open row above it. */
  doneFrom: { type: Number, default: -1 },
});

const rows = useItems(props);

const entries = usePlanningRowEntries(rows, () => props.doneFrom);

const { isTabbable } = usePlanningRows();
const { canSelect } = usePlanningSelection();
const rowsList = useTemplateRef('rowsList');
usePlanningSortable(useComponentElement(rowsList), () => props.draggable);
</script>

<template>
  <List :id="id" ref="rowsList" :data-group="group" class="planning-rows">
    <ListItem
      v-for="entry in entries"
      :key="entry.key"
      :aria-hidden="entry.row ? undefined : 'true'"
      :data-code="entry.row?.value"
      :data-column="entry.row?.raw.column"
    >
      <PlanningDoneDivider v-if="!entry.row" :count="rows.length - doneFrom" />
      <PlanningRow
        v-else
        :handle="handle"
        :list="list"
        :selectable="canSelect && list === 'main'"
        :tabbable="isTabbable(list, entry.row.value)"
        :ticket="entry.row.raw"
      />
    </ListItem>
    <ListItem v-if="!rows.length" class="planning-rows-empty">
      <EmptyMessage>{{ empty }}</EmptyMessage>
    </ListItem>
  </List>
</template>

<style scoped>
.planning-rows {
  padding: 4px 8px 8px;
  border-top: 1px solid var(--border);
}

.planning-rows-empty {
  padding: 14px 8px 8px 36px;
}

.planning-rows-line {
  height: 0;
  margin: 0 8px -2px;
  border-top: 2px solid var(--accent);
  position: relative;
  overflow: visible;
}

.planning-rows-line::before {
  content: '';
  position: absolute;
  left: -4px;
  top: -5px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
}

.planning-rows-line > * {
  display: none;
}

.planning-rows-origin {
  pointer-events: none;
}

.planning-rows-lifted {
  pointer-events: none;
  container: planning-rows-lifted / inline-size;
}

.planning-rows-lifted > [data-planning-row] {
  background: var(--surface);
  box-shadow:
    0 0 0 1px var(--accent),
    var(--shadow-float);
  transform: translate(24px, 12px) rotate(-1.2deg);
}

/* Rows narrower than 560px take three lines, and the lifted copy is 48px narrower there so its badge stays in view */
@container planning-rows-lifted (width < 560px) {
  .planning-rows-lifted > [data-planning-row] {
    width: calc(100% - 48px);
  }
}

/* The lifted copy shows its row with no checkbox */
.planning-rows-lifted > [data-planning-row] :deep([data-select]) {
  opacity: 0;
}

.planning-rows-lifted > [data-planning-row] :deep([data-planning-row-count]) {
  display: inline-flex;
}
</style>
