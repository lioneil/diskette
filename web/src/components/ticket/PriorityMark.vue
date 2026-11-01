<script setup>
import { usePriorityMark } from '@/composables/usePriorityMark.js';

/**
 * The icon that marks a priority, in the priority's own color. Its size is the CSS custom property
 * `--priority-size`, 16px unless a parent sets another.
 *
 * @typedef {Object} Props
 * @property {string} [level=''] - A priority in any letter case. A missing or unknown one draws nothing.
 * @property {string} [label=''] - Text to write beside the icon in the same color.
 */

/** @type {Props} */
const props = defineProps({
  level: { type: String, default: '' },
  label: { type: String, default: '' },
});

const { icon, tone } = usePriorityMark(() => props.level);
</script>

<template>
  <span v-if="icon" :class="['dk-priority-mark', `dk-priority-${tone}`]">
    <component :is="icon" class="dk-priority-icon" />
    <span v-if="label" class="dk-priority-label">{{ label }}</span>
  </span>
</template>

<style scoped>
.dk-priority-mark {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dk-priority-mark .dk-priority-icon {
  width: var(--priority-size, 16px);
  height: var(--priority-size, 16px);
}
.dk-priority-label {
  font-size: var(--fs-xs);
  font-weight: 600;
}
.dk-priority-critical {
  color: var(--error);
}
.dk-priority-high {
  color: var(--warning);
}
.dk-priority-medium {
  color: var(--success);
}
.dk-priority-low {
  color: var(--info);
}
.dk-priority-trivial {
  color: var(--secondary);
}
</style>
