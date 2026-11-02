<script setup>
import { useSprintDetails } from '@/composables/useSprintDetails.js';

/**
 * A sprint's progress: the bar is how many of its points are done, the tick on it is how much of its time has gone, so
 * a bar short of its tick is behind pace, and the numbers say the same in text. The bar is decorative.
 *
 * @typedef {Object} Props
 * @property {Object} sprint - The sprint: `done_points` and `scope_points`.
 * @property {Object} days - Where today is in it: `text`, `late` and `pace` (null draws no tick), from `sprintDays`.
 */

/** @type {Props} */
const props = defineProps({
  sprint: { type: Object, required: true },
  days: { type: Object, required: true },
});

const { done } = useSprintDetails(() => props.sprint);
</script>

<template>
  <div class="dk-sprint-progress">
    <span class="dk-sprint-track" aria-hidden="true">
      <span class="bar"><span :style="{ width: `${done}%` }"></span></span>
      <span v-if="days.pace !== null" class="dk-sprint-pace" :style="{ left: `${days.pace * 100}%` }"></span>
    </span>
    <div class="dk-sprint-numbers">
      <span
        ><b>{{ sprint.done_points }}</b> of {{ sprint.scope_points }} points done</span
      >
      <span v-if="days.text" :class="{ 'dk-sprint-late': days.late }">{{ days.text }}</span>
    </div>
  </div>
</template>

<style scoped>
.dk-sprint-progress {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}
.dk-sprint-track {
  position: relative;
  display: block;
}
.dk-sprint-track .bar {
  display: block;
  height: 8px;
}
.dk-sprint-track .bar > span {
  background: var(--success);
}
.dk-sprint-pace {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 2px;
  margin-left: -1px;
  border-radius: 1px;
  background: var(--text);
}
.dk-sprint-numbers {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
  color: var(--text-dim);
}
.dk-sprint-numbers b {
  color: var(--text);
  font-weight: 600;
}
.dk-sprint-numbers .dk-sprint-late {
  color: var(--warning);
  font-weight: 600;
}
</style>
