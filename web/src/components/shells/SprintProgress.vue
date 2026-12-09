<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import ProgressBar from '@/components/feedback/ProgressBar.vue';
import { useSprintDetails } from '@/composables/useSprintDetails.js';

/**
 * A sprint's progress: the bar is how many of its points are done, the tick on it is how much of its time has gone, so
 * a bar short of its tick is behind pace, and the numbers say the same in text. The bar is decorative.
 */
const props = defineProps({
  /** The sprint: `done_points` and `scope_points`. */
  sprint: { type: /** @type {import('vue').PropType<import('@/api/sprints.js').Sprint>} */ (Object), required: true },
  /** Where today is in it: `text`, `late` and `pace` (null draws no tick), from `sprintDays`. */
  days: { type: Object, required: true },
});

const { done } = useSprintDetails(() => props.sprint);
</script>

<template>
  <Flex direction="column" gap="default" class="sprint-progress">
    <Block
      tag="span"
      aria-hidden="true"
      :class="['sprint-progress-track', { 'sprint-progress-track-paced': days.pace !== null }]"
      :style="days.pace !== null ? { '--sprint-progress-pace': `${days.pace * 100}%` } : undefined"
    >
      <ProgressBar :model-value="done" color="success" :height="8" class="sprint-progress-bar" />
    </Block>
    <Flex justify="space-between" wrap gap="small" class="sprint-progress-numbers">
      <Block tag="span">
        <strong class="sprint-progress-done">{{ sprint.done_points }}</strong> of {{ sprint.scope_points }} points done
      </Block>
      <Block v-if="days.text" tag="span" :class="{ 'sprint-progress-days-late': days.late }">
        {{ days.text }}
      </Block>
    </Flex>
  </Flex>
</template>

<style scoped>
.sprint-progress {
  margin-top: 4px;
}
.sprint-progress-track {
  position: relative;
  display: block;
}
/* The global `[data-color]` rule would give the bar `--success`; the token is `--success` in Light and Dark and `--primary` in the retro themes */
.sprint-progress-bar {
  --color: var(--sprint-progress-fill);
}
/* The tick on the bar marks how much of the sprint's time has gone */
.sprint-progress-track-paced::after {
  content: '';
  position: absolute;
  top: -4px;
  bottom: -4px;
  left: var(--sprint-progress-pace);
  width: 2px;
  margin-left: -1px;
  border-radius: 1px;
  background: var(--text);
}
.sprint-progress-numbers {
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
  color: var(--text-dim);
}
.sprint-progress-done {
  color: var(--text);
  font-weight: 600;
}
.sprint-progress-days-late {
  color: var(--warning);
  font-weight: 600;
}
</style>
