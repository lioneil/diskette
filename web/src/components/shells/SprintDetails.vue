<script setup>
import Button from '@/components/controls/Button.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import { useSprintDetails } from '@/composables/useSprintDetails.js';
import { useSprintFilter } from '@/composables/useSprintFilter.js';

/**
 * A sprint's details, the same in the app bar's popover and in the phone's bottom sheet. The bar is how many of the
 * sprint's points are done; the tick on it is how much of its time has gone, so a bar short of its tick is behind
 * pace. The button shows only the sprint's tickets on the board, or every ticket again.
 *
 * @typedef {Object} Props
 * @property {Object} sprint - The sprint: `code`, `name`, `start`, `end`, `goal`, `done_points` and `scope_points`.
 * @property {Object} days - Where today falls in it: `text`, `late` and `pace`, from `sprintDays`.
 */

/** @type {Props} */
const props = defineProps({
  sprint: { type: Object, required: true },
  days: { type: Object, required: true },
});

const { range, done } = useSprintDetails(() => props.sprint);
const { filtering, toggleFilter } = useSprintFilter(() => props.sprint);
</script>

<template>
  <div class="dk-sprint-details">
    <div class="dk-sprint-head">
      <IconTimer />
      <h2>{{ sprint.name }}</h2>
      <span class="badge">{{ sprint.code }}</span>
    </div>
    <p v-if="range" class="dk-sprint-dates">{{ range }}</p>
    <p v-if="sprint.goal" class="dk-sprint-goal">{{ sprint.goal }}</p>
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
    <Button :variant="filtering ? 'outline' : 'primary'" size="sm" class="dk-sprint-action" @click="toggleFilter()">
      {{ filtering ? 'Show every ticket' : 'Show only its tickets' }}
    </Button>
  </div>
</template>

<style scoped>
.dk-sprint-details {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dk-sprint-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dk-sprint-head .i {
  width: 17px;
  height: 17px;
  color: var(--text-dim);
}
.dk-sprint-head h2 {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  color: var(--heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-sprint-dates {
  margin: -6px 0 0 25px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
.dk-sprint-goal {
  margin: 0;
  font-size: var(--fs-md);
  line-height: var(--lh-body);
  color: var(--text);
}
.dk-sprint-track {
  position: relative;
  display: block;
  margin-top: 4px;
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
  gap: 8px;
  white-space: nowrap;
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
.dk-sprint-action {
  justify-content: center;
  margin-top: 4px;
}
.dk-sprint-action:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}

/* On a phone the details are a bottom sheet, and the button a full touch target */
@media (max-width: 760px) {
  .dk-sprint-action {
    height: 40px;
  }
}
</style>
