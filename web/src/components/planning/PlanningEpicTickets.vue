<script setup>
import { computed, useId } from 'vue';
import Block from '@/components/containers/Block.vue';
import Button from '@/components/controls/Button.vue';
import Badge from '@/components/feedback/Badge.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import PlanningEpicTicketGroup from '@/components/planning/PlanningEpicTicketGroup.vue';
import { useToggle } from '@/composables/useToggle.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';
import { usePlanningEpicsNavigation } from '@/composables/usePlanningEpicsNavigation.js';

/**
 * The tickets of one expanded epic on the Planning page: a group for the active sprint, each planned sprint and the
 * Backlog, then the tickets in closed sprints folded under one heading, each closed sprint its own group, newest first.
 * The fold's state is not kept.
 */
const props = defineProps({
  /** The epic's code. */
  epic: { type: String, required: true },
});

/**
 * A ticket was picked.
 *
 * @type {(e: 'pick', code: string) => void}
 */
const emit = defineEmits(['pick']);

const id = useId();
const { groupsFor, closedFor } = usePlanningEpics();
const { progressOf } = useEpicProgress();
const { isTabbable } = usePlanningEpicsNavigation();
const { isOn: closedOpen, toggle: toggleClosed } = useToggle();
const total = computed(() => progressOf(props.epic).total);
const closed = computed(() => closedFor(props.epic));
</script>

<template>
  <Block v-if="total === 0" tag="p" class="planning-epic-tickets-empty">No tickets yet.</Block>
  <template v-else>
    <PlanningEpicTicketGroup v-for="g in groupsFor(epic)" :key="g.key" :group="g" @pick="emit('pick', $event)" />
    <template v-if="closed.count > 0">
      <Button
        variant="ghost"
        size="x-small"
        class="planning-epic-tickets-fold"
        :tabindex="isTabbable(epic) ? 0 : -1"
        :aria-expanded="closedOpen"
        :aria-controls="id"
        @click="toggleClosed"
      >
        <IconChevronDown size="small" />
        Closed sprints
        <Badge>{{ closed.count }}</Badge>
      </Button>
      <Block v-if="closedOpen" :id="id">
        <PlanningEpicTicketGroup v-for="g in closed.groups" :key="g.key" :group="g" @pick="emit('pick', $event)" />
      </Block>
    </template>
  </template>
</template>

<style scoped>
.planning-epic-tickets-empty {
  margin: 0;
  padding: 8px 8px 8px 12px;
  font-size: var(--fs-sm);
  line-height: 1.45;
  color: var(--text-dim);
}

.planning-epic-tickets-fold {
  margin-top: 8px;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--text-dim);
}

.planning-epic-tickets-fold svg {
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}

.planning-epic-tickets-fold[aria-expanded='true'] svg {
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .planning-epic-tickets-fold svg {
    transition: none;
  }
}
</style>
