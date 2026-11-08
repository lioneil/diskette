<script setup>
const props = defineProps({
  /** Draws the term in the dim text color. */
  muted: { type: Boolean, default: false },
});
</script>

<template>
  <dt :class="['description-term', { 'description-term-muted': props.muted }]"><slot /></dt>
</template>

<style scoped>
.description-term-muted {
  color: var(--text-dim);
}
</style>
