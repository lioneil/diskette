<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import SprintProgress from '@/components/shells/SprintProgress.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Badge from '@/components/feedback/Badge.vue';
import { usePlanningRoute } from '@/composables/usePlanningRoute.js';
import { useSprintDetails } from '@/composables/useSprintDetails.js';

/**
 * A sprint's details, the same in a sprint button's popover and in the phone's bottom sheet. The bar is how many of the
 * sprint's points are done; the caret over it is how much of its time has gone, so a runner short of the caret is behind
 * pace. The button opens the Planning page and closes the details.
 */
const props = defineProps({
  /** The sprint: `code`, `name`, `start`, `end`, `goal`, `done_points` and `scope_points`. */
  sprint: { type: /** @type {import('vue').PropType<import('@/api/sprints.js').Sprint>} */ (Object), required: true },
  /** Where today falls in it: `text`, `late` and `pace`, from `sprintDays`. */
  days: { type: Object, required: true },
});

/** @type {{(e: 'navigate'): void}} */
const emit = defineEmits(['navigate']);

const { range } = useSprintDetails(() => props.sprint);
const { openPlanning } = usePlanningRoute(() => emit('navigate'));
</script>

<template>
  <Flex direction="column" gap="default">
    <Flex align="baseline" gap="small">
      <IconTimer class="sprint-details-icon" size="large" />
      <h2 class="sprint-details-title">{{ sprint.name }}</h2>
      <Badge>{{ sprint.code }}</Badge>
    </Flex>
    <p v-if="range" class="sprint-details-dates">{{ range }}</p>
    <p v-if="sprint.goal" class="sprint-details-goal">{{ sprint.goal }}</p>
    <SprintProgress :days="days" :sprint="sprint" />
    <Button class="sprint-details-action" color="primary" size="small" variant="solid" @click="openPlanning()">
      Open Planning
    </Button>
  </Flex>
</template>

<style scoped>
/* The icon hangs a little below the first line's baseline, which centers it on that line. */
.sprint-details-icon {
  flex-shrink: 0;
  transform: translateY(3px);
  color: var(--text-dim);
}
.sprint-details-title {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--heading);
  overflow-wrap: anywhere;
}
.sprint-details-dates {
  margin: -8px 0 0 26px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
.sprint-details-goal {
  margin: 0;
  font-size: var(--fs-md);
  line-height: var(--lh-body);
  color: var(--text);
}
.sprint-details-action {
  margin-top: 4px;
}

/* On a phone the details are a bottom sheet, and the button a full touch target */
@media (max-width: 760px) {
  .sprint-details-action {
    height: 40px;
  }
}
</style>
