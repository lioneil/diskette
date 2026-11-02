<script setup>
import PlanningRow from '@/components/planning/PlanningRow.vue';
import { usePlanningRows } from '@/composables/usePlanningRows.js';

/**
 * The ticket rows of one Planning group, as a list. An empty group says why it is empty instead.
 *
 * @typedef {Object} Props
 * @property {string} id - The list's id, which the group's chevron controls.
 * @property {Object[]} rows - The tickets, in the order to show them.
 * @property {string} empty - What the list says when it has no rows.
 * @property {'main' | 'closed'} [list='main'] - The row list the rows belong to, one Tab stop each.
 * @property {boolean} [handle=false] - Whether each row shows its drag handle.
 */

/** @type {Props} */
defineProps({
  id: { type: String, required: true },
  rows: { type: Array, required: true },
  empty: { type: String, required: true },
  list: { type: String, default: 'main' },
  handle: { type: Boolean, default: false },
});

const { isTabbable } = usePlanningRows();
</script>

<template>
  <ul :id="id" class="dk-planning-rows">
    <li v-for="t in rows" :key="t.code">
      <PlanningRow :ticket="t" :list="list" :handle="handle" :tabbable="isTabbable(list, t.code)" />
    </li>
    <li v-if="!rows.length" class="dk-planning-none">{{ empty }}</li>
  </ul>
</template>

<style scoped>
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
