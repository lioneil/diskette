<script setup>
const props = defineProps({
  /** The id of the control the label names. */
  for: { type: String, required: true },
  /** Whether the control is required. */
  required: { type: Boolean, default: false },
  /** Draws the label for a control beside it on one line: normal weight, dim text, no wrapping. */
  inline: { type: Boolean, default: false },
});
</script>

<template>
  <label :class="['control-label', { 'control-label-inline': props.inline }]" :for="props.for">
    <slot />
    <span v-if="props.required" aria-hidden="true" class="control-label-required">*</span>
  </label>
</template>

<style scoped>
.control-label {
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--text);
}

.control-label-inline {
  font-weight: 400;
  color: var(--text-dim);
  white-space: nowrap;
}

.control-label-required {
  color: var(--error);
  margin-left: var(--space-1);
}
</style>
