<script setup>
import Flex from '@/components/containers/Flex.vue';
import { usePriorityMark } from '@/composables/usePriorityMark.js';

/**
 * The icon that marks a priority, in the priority's own color. Its size is the CSS custom property
 * `--priority-size`, 16px unless a parent sets another.
 */
const props = defineProps({
  /** A priority in any letter case. A missing or unknown one draws nothing. */
  level: { type: String, default: '' },
  /** Text written beside the icon in the same color. */
  text: { type: String, default: '' },
});

/** The class of each tone's color. */
const TONE_CLASS = {
  critical: 'priority-mark-critical',
  high: 'priority-mark-high',
  medium: 'priority-mark-medium',
  low: 'priority-mark-low',
  trivial: 'priority-mark-trivial',
};

const { icon, tone } = usePriorityMark(() => props.level);
</script>

<template>
  <Flex
    v-if="icon"
    :class="TONE_CLASS[tone]"
    align="center"
    data-component="PriorityMark"
    gap="x-small"
    inline
    tag="span"
  >
    <component :is="icon" class="priority-mark-icon" />
    <small v-if="text" class="priority-mark-label">{{ text }}</small>
  </Flex>
</template>

<style scoped>
.priority-mark-icon {
  font-size: var(--priority-size, 16px);
}
.priority-mark-label {
  font-size: var(--fs-xs);
  font-weight: 600;
  /* The token is `currentcolor` in Light and Dark, so the name takes the icon's tone, and `--text` in the retro themes */
  color: var(--priority-label);
}
.priority-mark-critical {
  color: var(--priority-critical);
}
.priority-mark-high {
  color: var(--priority-high);
}
.priority-mark-medium {
  color: var(--priority-medium);
}
.priority-mark-low {
  color: var(--priority-low);
}
.priority-mark-trivial {
  color: var(--priority-trivial);
}
</style>
