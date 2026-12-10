<script setup>
/** A small round dot that shows a status color. */
const props = defineProps({
  /** A CSS color for the dot; empty draws the secondary color. */
  bgColor: { type: String, default: '' },
});
</script>

<template>
  <span
    class="status-dot"
    data-status-dot
    aria-hidden="true"
    :style="{ '--status-dot-color': props.bgColor || undefined }"
  />
</template>

<style scoped>
.status-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--status-dot-color, var(--secondary));
}
</style>
