<script setup>
import Button from '@/components/controls/Button.vue';
import SprintProgress from '@/components/shells/SprintProgress.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Badge from '@/components/controls/Badge.vue';
import { useSprintDetails } from '@/composables/useSprintDetails.js';
import { useSprintFilter } from '@/composables/useSprintFilter.js';

/**
 * A sprint's details, the same in the app bar's popover and in the phone's bottom sheet. The bar is how many of the
 * sprint's points are done; the tick on it is how much of its time has gone, so a bar short of its tick is behind
 * pace. The button shows only the sprint's tickets on the board, or every ticket again.
 */
const props = defineProps({
  /** The sprint: `code`, `name`, `start`, `end`, `goal`, `done_points` and `scope_points`. */
  sprint: { type: /** @type {import('vue').PropType<import('@/api/sprints.js').Sprint>} */ (Object), required: true },
  /** Where today falls in it: `text`, `late` and `pace`, from `sprintDays`. */
  days: { type: Object, required: true },
});

const { range } = useSprintDetails(() => props.sprint);
const { filtering, toggleFilter } = useSprintFilter(() => props.sprint);
</script>

<template>
  <div class="dk-sprint-details">
    <div class="dk-sprint-head">
      <IconTimer />
      <h2>{{ sprint.name }}</h2>
      <Badge>{{ sprint.code }}</Badge>
    </div>
    <p v-if="range" class="dk-sprint-dates">{{ range }}</p>
    <p v-if="sprint.goal" class="dk-sprint-goal">{{ sprint.goal }}</p>
    <SprintProgress :sprint="sprint" :days="days" />
    <Button :variant="filtering ? 'outline' : 'primary'" size="small" class="dk-sprint-action" @click="toggleFilter()">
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
