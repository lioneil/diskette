<script setup>
import { useId } from 'vue';
import ControlGroup from '@/components/controls/ControlGroup.vue';
import { useRadioGroup } from '@/composables/useRadioGroup.js';

/**
 * A labelled group of `RadioOption` children that share one choice. The label is the group's legend, and every
 * option's input takes the group's name, so the arrow keys move between them.
 */
const props = defineProps({
  /** The group's legend. */
  label: { type: String, required: true },
});
const model = defineModel({ type: String, default: '' });
useRadioGroup({ model, name: useId() });
</script>

<template>
  <ControlGroup :legend="props.label" class="radio-group"><slot /></ControlGroup>
</template>

<style scoped>
.radio-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
</style>
