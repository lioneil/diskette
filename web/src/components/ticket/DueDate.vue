<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import IconCalendar from '@/components/icons/IconCalendar.vue';
import { useDueDate } from '@/composables/useDueDate.js';

/**
 * A ticket's due date as a calendar icon and words in the color of its state, with the full date in its tooltip. It
 * draws nothing for a ticket with no due date.
 */
const props = defineProps({
  /** The ticket: its `due`, `column` and `resolved`. */
  ticket: { type: Object, required: true },
  /** Whether the calendar icon is left out, as under a column heading that says what the date is. */
  hideIcon: { type: Boolean, default: false },
});

const { dueOf } = useDueDate();
const due = computed(() => dueOf(props.ticket));
</script>

<template>
  <Flex
    v-if="due"
    :class="['due-date', { 'due-date-marked': due.color !== 'default' }]"
    :data-color="due.color"
    :title="due.title"
    align="center"
    gap="x-small"
    inline
    tag="span"
  >
    <IconCalendar v-if="!hideIcon" size="x-small" />
    <Block aria-hidden="true" tag="span">{{ due.text }}</Block>
    <VisuallyHidden>{{ due.spoken }}</VisuallyHidden>
  </Flex>
</template>

<style scoped>
.due-date {
  flex-shrink: 0;
  color: var(--color-label);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.due-date-marked {
  font-weight: 600;
}
</style>
