<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import ProgressBar from '@/components/feedback/ProgressBar.vue';
import IconFlag from '@/components/icons/IconFlag.vue';
import IconPersonRunning from '@/components/icons/IconPersonRunning.vue';
import IconRabbit from '@/components/icons/IconRabbit.vue';
import { useSprintDetails } from '@/composables/useSprintDetails.js';
import { useTheme } from '@/composables/useTheme.js';

/**
 * A sprint's progress: the bar is how many of its points are done, the caret over it is how much of its time has gone, so
 * a bar short of its caret is behind pace, and the numbers say the same in text. A runner, or a rabbit in
 * the retro themes, marks the end of the fill on the way to the flag after the bar. The bar, the runner and the flag
 * are decorative.
 */
const props = defineProps({
  /** The sprint: `done_points` and `scope_points`. */
  sprint: { type: /** @type {import('vue').PropType<import('@/api/sprints.js').Sprint>} */ (Object), required: true },
  /** Where today is in it: `text`, `late` and `pace` (null draws no caret), from `sprintDays`. */
  days: { type: Object, required: true },
});

const { done } = useSprintDetails(() => props.sprint);
const { isRetro } = useTheme();
const color = computed(() => (isRetro.value ? 'primary' : 'success'));
const runner = computed(() => (isRetro.value ? IconRabbit : IconPersonRunning));
</script>

<template>
  <Flex direction="column" gap="default" class="sprint-progress">
    <Flex align="center" gap="small">
      <Block
        tag="span"
        aria-hidden="true"
        :class="['sprint-progress-track', { 'sprint-progress-track-paced': days.pace !== null }]"
        :style="{ '--sprint-progress-done': done / 100, '--sprint-progress-pace': days.pace }"
      >
        <ProgressBar :model-value="done" :color="color" :height="8" />
        <Sheet tag="span" :color="color" rounded="pill" class="sprint-progress-handle">
          <component :is="runner" size="default" />
        </Sheet>
      </Block>
      <IconFlag size="large" />
    </Flex>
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
  flex: 1;
  container-type: inline-size;
}
/* The handle covers the end of the fill and stays inside the track at both ends */
.sprint-progress-handle {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: calc(var(--sprint-progress-done) * (100% - 28px));
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 3px solid var(--handle-ring);
  box-shadow: var(--shadow-handle);
  transform: translateY(-50%);
  transition: left 0.3s var(--ease-out);
}
/* The caret above the bar marks how much of the sprint's time has gone. It rests just above the bar and rises over the
   handle as the two meet, so both show when the sprint is on pace. It moves on the handle's scale, so on pace the two line up. */
.sprint-progress-track-paced::after {
  --caret-gap: calc((var(--sprint-progress-pace) - var(--sprint-progress-done)) * (100cqw - 28px));
  --caret-lift: clamp(0px, 22px - max(var(--caret-gap), -1 * var(--caret-gap)), 10px);

  content: '';
  position: absolute;
  top: calc(-8px - var(--caret-lift));
  left: calc(14px + var(--sprint-progress-pace) * (100% - 28px));
  margin-left: -6px;
  border: 6px solid transparent;
  border-top-color: var(--text-dim);
  border-bottom-width: 0;
  filter: drop-shadow(var(--shadow-handle));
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
