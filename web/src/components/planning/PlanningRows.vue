<script setup>
import { useTemplateRef } from 'vue';
import PlanningRow from '@/components/planning/PlanningRow.vue';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { useItems } from '@/composables/useItems.js';
import { usePlanningSortable } from '@/composables/usePlanningSortable.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * The ticket rows of one Planning group, as a list. An empty group says why it is empty instead.
 */
const props = defineProps(
  makeItemsProps({
    /** The list's id, which the group's chevron controls. */
    id: { type: String, required: true },
    /** The tickets, in the order to show them. */
    items: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Ticket[]>} */ (Array), required: true },
    /** The key of a ticket that holds its title. */
    itemTitle: { type: String, default: 'title' },
    /** The key of a ticket that holds its code, also each row's key. */
    itemValue: { type: String, default: 'code' },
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
  }),
);

const rows = useItems(props);

const { isTabbable } = usePlanningRows();
const rowsList = useTemplateRef('rowsList');
usePlanningSortable(rowsList, () => props.draggable);
</script>

<template>
  <ul :id="id" ref="rowsList" class="dk-planning-rows" :data-group="group">
    <li v-for="row in rows" :key="row.value" :data-code="row.value" :data-column="row.raw.column">
      <PlanningRow :ticket="row.raw" :list="list" :handle="handle" :tabbable="isTabbable(list, row.value)" />
    </li>
    <li v-if="!rows.length" class="dk-planning-none">{{ empty }}</li>
  </ul>
</template>

<style scoped>
.dk-planning-line {
  height: 0;
  margin: 0 8px -2px;
  border-top: 2px solid var(--accent);
  position: relative;
  overflow: visible;
}
.dk-planning-line::before {
  content: '';
  position: absolute;
  left: -4px;
  top: -5px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
}
.dk-planning-line > * {
  display: none;
}
.dk-planning-origin {
  opacity: 0.4;
  pointer-events: none;
}
.dk-planning-lifted {
  pointer-events: none;
}
.dk-planning-lifted > * {
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: var(--surface);
  box-shadow: var(--shadow-float);
  transform: translate(24px, 12px) rotate(-1.2deg);
}
.dk-planning-rows {
  list-style: none;
  margin: 0;
  padding: 4px 8px 8px;
  border-top: 1px solid var(--border);
}
.dk-planning-none {
  padding: 14px 8px 8px 36px;
  font-size: var(--fs-md);
  color: var(--text-dim);
}
</style>
