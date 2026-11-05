<script setup>
import Block from '@/components/containers/Block.vue';

const props = defineProps({
  /** The id of the control the label names. */
  for: { type: String, required: true },
  /** Whether the control is required. */
  required: { type: Boolean, default: false },
});
</script>

<template>
  <label :for="props.for" class="control-label">
    <slot />
    <Block v-if="props.required" tag="span" class="control-label-required" aria-hidden="true">*</Block>
  </label>
</template>

<style scoped>
.control-label {
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--text);
}

.control-label-required {
  color: var(--error);
  margin-left: var(--space-1);
}
</style>
