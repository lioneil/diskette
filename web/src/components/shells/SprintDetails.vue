<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import SprintProgress from '@/components/shells/SprintProgress.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Badge from '@/components/feedback/Badge.vue';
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
  <Flex direction="column" gap="default">
    <Flex align="center" gap="small">
      <IconTimer size="large" class="sprint-details-icon" />
      <h2 class="sprint-details-title">{{ sprint.name }}</h2>
      <Badge>{{ sprint.code }}</Badge>
    </Flex>
    <p v-if="range" class="sprint-details-dates">{{ range }}</p>
    <p v-if="sprint.goal" class="sprint-details-goal">{{ sprint.goal }}</p>
    <SprintProgress :sprint="sprint" :days="days" />
    <Button
      :type="filtering ? null : 'primary'"
      :variant="filtering ? 'outline' : 'solid'"
      size="small"
      class="sprint-details-action"
      @click="toggleFilter()"
    >
      {{ filtering ? 'Show every ticket' : 'Show only its tickets' }}
    </Button>
  </Flex>
</template>

<style scoped>
.sprint-details-icon {
  color: var(--text-dim);
}
.sprint-details-title {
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
