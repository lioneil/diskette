<script setup>
import { useTemplateRef } from 'vue';
import PlanningRow from '@/components/planning/PlanningRow.vue';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { usePlanningSortable } from '@/composables/usePlanningSortable.js';

/**
 * The ticket rows of one Planning group, as a list. An empty group says why it is empty instead.
 *
 * @typedef {Object} Props
 * @property {string} id - The list's id, which the group's chevron controls.
 * @property {Object[]} rows - The tickets, in the order to show them.
 * @property {string} empty - What the list says when it has no rows.
 * @property {'main' | 'closed'} [list='main'] - The row list the rows belong to, one Tab stop each.
 * @property {boolean} [handle=false] - Whether each row shows its drag handle.
 * @property {string} [group=''] - The code of the group the rows belong to, which a drag reads to name its target.
 * @property {boolean} [draggable=false] - Whether the rows can be dragged to and from this list.
 */

/** @type {Props} */
const props = defineProps({
  id: { type: String, required: true },
  rows: { type: Array, required: true },
  empty: { type: String, required: true },
  list: { type: String, default: 'main' },
  handle: { type: Boolean, default: false },
  group: { type: String, default: '' },
  draggable: { type: Boolean, default: false },
});

const { isTabbable } = usePlanningRows();
const rowsList = useTemplateRef('rowsList');
usePlanningSortable(rowsList, () => props.draggable);
</script>

<template>
  <ul :id="id" ref="rowsList" class="dk-planning-rows" :data-group="group">
    <li v-for="t in rows" :key="t.code" :data-code="t.code" :data-column="t.column">
      <PlanningRow :ticket="t" :list="list" :handle="handle" :tabbable="isTabbable(list, t.code)" />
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
