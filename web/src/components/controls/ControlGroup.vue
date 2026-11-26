<script setup>
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

const props = defineProps({
  /** The name of the group, read by assistive technology. */
  legend: { type: String, required: true },
  ...makeDisabledProps(),
});
</script>

<template>
  <fieldset class="control-group" :disabled="props.disabled">
    <legend class="control-group-legend">{{ props.legend }}</legend>
    <slot />
  </fieldset>
</template>

<style scoped>
.control-group {
  border: 0;
  padding: 0;
  margin: 0;
}

.control-group-legend {
  padding: 0;
  margin-bottom: var(--space-2);
  font-size: var(--fs-ui);
  font-weight: 600;
}
</style>
