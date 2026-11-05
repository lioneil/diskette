<script setup>
const props = defineProps({
  /** The id the control's `aria-describedby` points to. */
  id: { type: String, required: true },
});
</script>

<template>
  <p :id="props.id" class="control-hint"><slot /></p>
</template>

<style scoped>
.control-hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-dim);
}
</style>
