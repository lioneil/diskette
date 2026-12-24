<script setup>
const props = defineProps({
  /** Whether the line runs top to bottom and stretches to the height of a flex row. */
  vertical: { type: Boolean, default: false },
  /** Draws the stronger border color. */
  strong: { type: Boolean, default: false },
});
</script>

<template>
  <hr
    :aria-orientation="props.vertical ? 'vertical' : undefined"
    :class="['divider', { 'divider-vertical': props.vertical, 'divider-strong': props.strong }]"
  />
</template>

<style scoped>
.divider {
  height: 1px;
  margin: 0;
  border: 0;
  background: var(--border);
}

.divider-vertical {
  flex-shrink: 0;
  align-self: stretch;
  width: 1px;
  height: auto;
}

.divider-strong {
  background: var(--border-strong);
}
</style>
